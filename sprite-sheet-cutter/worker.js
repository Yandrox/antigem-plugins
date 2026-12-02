'use strict';

// sprite-sheet-cutter — plan de frames de un sprite sheet local.
// Sin red ni librerías: chrome.antigem (antigemFiles), JavaScript puro.
// El worker mide la imagen, valida la rejilla/frames y escribe el mapa JSON.
// El recorte físico de cada frame se hace con ffmpeg siguiendo la skill.

const SCHEMA_VERSION = 1;
const MAX_SHEET_BYTES = 24 * 1024 * 1024; // 24 MiB
const MAX_JSON_BYTES = 4 * 1024 * 1024; // 4 MiB
const MAX_RETURN_BYTES = 64 * 1024; // 64 KiB
const MAX_FRAMES = 500;
const MAX_GRID_SIDE = 128;
const MAX_NAME_LENGTH = 80;
const MAX_PREVIEW = 20;
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

function asText(value) {
  return value == null ? '' : String(value);
}

function both(es, en) {
  return `${es} / ${en}`;
}

function fail(es, en) {
  throw new Error(both(es, en));
}

function utf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(asText(text));
  const escaped = unescape(encodeURIComponent(asText(text)));
  const out = new Uint8Array(escaped.length);
  for (let index = 0; index < escaped.length; index++) out[index] = escaped.charCodeAt(index) & 0xff;
  return out;
}

function u16be(data, offset) {
  return (data[offset] << 8) | data[offset + 1];
}

function u32be(data, offset) {
  return ((data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]) >>> 0;
}

function u16le(data, offset) {
  return data[offset] | (data[offset + 1] << 8);
}

function u24le(data, offset) {
  return data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16);
}

function u32le(data, offset) {
  return (data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)) >>> 0;
}

function base64ToBytes(base64) {
  const clean = asText(base64).replace(/\s/g, '');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const output = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let cursor = 0;
  for (let index = 0; index < clean.length; index++) {
    const value = alphabet.indexOf(clean[index]);
    if (value < 0) break;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output[cursor++] = (buffer >>> bits) & 0xff;
    }
  }
  return output.subarray(0, cursor);
}

function normalizePath(value, labelEs, labelEn, extensions) {
  const raw = asText(value).trim();
  if (!raw) fail(`Falta ${labelEs}`, `${labelEn} is required`);
  if (raw.includes('..')) fail(`${labelEs} no puede contener ..`, `${labelEn} cannot contain ..`);
  if (!/^(~\/|\/sdcard\/|\/data\/)/.test(raw)) {
    fail(`${labelEs} debe empezar por ~/, /sdcard/ o /data/`,
      `${labelEn} must start with ~/, /sdcard/ or /data/`);
  }
  const allowed = Array.isArray(extensions) ? extensions : [extensions];
  if (!allowed.some(extension => raw.toLowerCase().endsWith(extension))) {
    fail(`${labelEs} debe terminar en ${allowed.join(', ')}`,
      `${labelEn} must end in ${allowed.join(', ')}`);
  }
  return raw;
}

function startsWithBytes(data, bytes) {
  if (data.length < bytes.length) return false;
  return bytes.every((byte, index) => data[index] === byte);
}

function pngSize(data) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!startsWithBytes(data, signature)) return null;
  if (data.length < 24) fail('PNG truncado: faltan datos de cabecera', 'Truncated PNG: missing header data');
  return {format: 'png', width: u32be(data, 16), height: u32be(data, 20)};
}

function jpegSize(data) {
  if (data[0] !== 0xff || data[1] !== 0xd8) return null;
  let position = 2;
  while (position + 4 <= data.length) {
    if (data[position] !== 0xff) {
      position++;
      continue;
    }
    let marker = data[position + 1];
    while (marker === 0xff && position + 2 < data.length) {
      position++;
      marker = data[position + 1];
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      position += 2;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) break;
    if (position + 4 > data.length) break;
    const length = u16be(data, position + 2);
    if (length < 2) break;
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      if (position + 9 > data.length) break;
      return {format: 'jpeg', width: u16be(data, position + 7), height: u16be(data, position + 5)};
    }
    position += 2 + length;
  }
  fail('JPEG sin cabecera SOF legible', 'JPEG without a readable SOF header');
}

function webpSize(data) {
  if (data.length < 30) return null;
  if (!(data[0] === 0x52 && data[1] === 0x49 && data[2] === 0x46 && data[3] === 0x46)) return null;
  if (!(data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50)) return null;
  const chunk = String.fromCharCode(data[12], data[13], data[14], data[15]);
  if (chunk === 'VP8X') {
    return {format: 'webp', width: u24le(data, 24) + 1, height: u24le(data, 27) + 1};
  }
  if (chunk === 'VP8 ') {
    if (!(data[23] === 0x9d && data[24] === 0x01 && data[25] === 0x2a)) {
      fail('WebP VP8 sin código de inicio válido', 'WebP VP8 without a valid start code');
    }
    return {format: 'webp', width: u16le(data, 26) & 0x3fff, height: u16le(data, 28) & 0x3fff};
  }
  if (chunk === 'VP8L') {
    if (data[20] !== 0x2f) fail('WebP VP8L sin firma válida', 'WebP VP8L without a valid signature');
    const bits = u32le(data, 21);
    return {format: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1};
  }
  fail(`Chunk WebP no soportado: ${chunk}`, `Unsupported WebP chunk: ${chunk}`);
}

function imageSize(data) {
  const size = pngSize(data) || jpegSize(data) || webpSize(data);
  if (!size) fail('Formato no soportado: usa PNG, JPEG o WebP', 'Unsupported format: use PNG, JPEG or WebP');
  if (!size.width || !size.height) fail('La imagen no declara dimensiones válidas', 'Image does not declare valid dimensions');
  return size;
}

async function readImage(path) {
  let stat;
  try {
    stat = await chrome.antigem.stat({path});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  if (!stat.isFile) fail('La ruta de la hoja debe ser un archivo', 'Sheet path must be a file');
  if (!stat.size) fail('La hoja está vacía', 'Sheet is empty');
  if (stat.size > MAX_SHEET_BYTES) {
    fail(`La hoja supera el límite de ${MAX_SHEET_BYTES / (1024 * 1024)} MiB`,
      `Sheet exceeds the ${MAX_SHEET_BYTES / (1024 * 1024)} MiB limit`);
  }
  let base64;
  try {
    base64 = await chrome.antigem.readFile({path, encoding: 'base64'});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  const data = base64ToBytes(base64);
  if (data.length !== stat.size) {
    fail('El tamaño leído no coincide con el archivo', 'Read size does not match the file');
  }
  const size = imageSize(data);
  return {size: stat.size, width: size.width, height: size.height, format: size.format};
}

function requireInteger(value, labelEs, labelEn, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number)) {
    fail(`${labelEs} debe ser un entero`, `${labelEn} must be an integer`);
  }
  if (number < min) fail(`${labelEs} debe ser >= ${min}`, `${labelEn} must be >= ${min}`);
  if (max != null && number > max) fail(`${labelEs} debe ser <= ${max}`, `${labelEn} must be <= ${max}`);
  return number;
}

function requireDuration(value, labelEs, labelEn) {
  const number = Number(value == null ? 0 : value);
  if (!Number.isFinite(number) || number < 0) {
    fail(`${labelEs} debe ser un número >= 0`, `${labelEn} must be a number >= 0`);
  }
  return Math.round(number * 1000) / 1000;
}

function readGrid(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    fail('grid debe ser un objeto', 'grid must be an object');
  }
  const columns = requireInteger(raw.columns == null ? raw.cols : raw.columns,
    'grid.columns', 'grid.columns', 1, MAX_GRID_SIDE);
  const rows = requireInteger(raw.rows, 'grid.rows', 'grid.rows', 1, MAX_GRID_SIDE);
  const cellWidth = requireInteger(raw.cell_width == null ? raw.cellW : raw.cell_width,
    'grid.cell_width', 'grid.cell_width', 1, MAX_SHEET_BYTES);
  const cellHeight = requireInteger(raw.cell_height == null ? raw.cellH : raw.cell_height,
    'grid.cell_height', 'grid.cell_height', 1, MAX_SHEET_BYTES);
  const offsetX = requireInteger(raw.offset_x == null ? 0 : raw.offset_x,
    'grid.offset_x', 'grid.offset_x', 0, MAX_SHEET_BYTES);
  const offsetY = requireInteger(raw.offset_y == null ? 0 : raw.offset_y,
    'grid.offset_y', 'grid.offset_y', 0, MAX_SHEET_BYTES);
  const gapX = requireInteger(raw.gap_x == null ? 0 : raw.gap_x,
    'grid.gap_x', 'grid.gap_x', 0, MAX_SHEET_BYTES);
  const gapY = requireInteger(raw.gap_y == null ? 0 : raw.gap_y,
    'grid.gap_y', 'grid.gap_y', 0, MAX_SHEET_BYTES);
  const duration = requireDuration(raw.duration, 'grid.duration', 'grid.duration');
  const prefix = raw.prefix == null ? 'frame' : asText(raw.prefix).trim() || 'frame';
  if (!SAFE_NAME.test(prefix) || prefix.length > MAX_NAME_LENGTH - 12) {
    fail('grid.prefix solo admite letras, números, punto, guion y guion bajo (máx. 68)',
      'grid.prefix only allows letters, numbers, dot, hyphen and underscore (68 max)');
  }
  if (columns * rows > MAX_FRAMES) {
    fail(`La rejilla genera ${columns * rows} frames; el máximo es ${MAX_FRAMES}`,
      `Grid produces ${columns * rows} frames; the maximum is ${MAX_FRAMES}`);
  }
  return {columns, rows, cell_width: cellWidth, cell_height: cellHeight,
    offset_x: offsetX, offset_y: offsetY, gap_x: gapX, gap_y: gapY, duration, prefix};
}

function buildGridFrames(grid, image) {
  const right = grid.offset_x + grid.columns * grid.cell_width + (grid.columns - 1) * grid.gap_x;
  const bottom = grid.offset_y + grid.rows * grid.cell_height + (grid.rows - 1) * grid.gap_y;
  if (right > image.width || bottom > image.height) {
    fail(`La rejilla ocupa ${right}x${bottom} px y la hoja mide ${image.width}x${image.height}`,
      `Grid spans ${right}x${bottom} px but the sheet is ${image.width}x${image.height}`);
  }
  const frames = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let column = 0; column < grid.columns; column++) {
      frames.push({
        name: `${grid.prefix}-${row}-${column}`,
        rect: {
          x: grid.offset_x + column * (grid.cell_width + grid.gap_x),
          y: grid.offset_y + row * (grid.cell_height + grid.gap_y),
          width: grid.cell_width,
          height: grid.cell_height
        },
        duration: grid.duration
      });
    }
  }
  return frames;
}

function buildFrameList(list, image) {
  if (list.length === 0) fail('frames está vacío', 'frames is empty');
  if (list.length > MAX_FRAMES) fail(`Máximo ${MAX_FRAMES} frames`, `Maximum ${MAX_FRAMES} frames`);
  const names = new Set();
  return list.map((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      fail(`frames[${index}] debe ser un objeto`, `frames[${index}] must be an object`);
    }
    const label = `frames[${index}]`;
    const name = asText(raw.name).trim() || `frame-${index}`;
    if (name.length > MAX_NAME_LENGTH) {
      fail(`${label}.name supera ${MAX_NAME_LENGTH} caracteres`,
        `${label}.name exceeds ${MAX_NAME_LENGTH} characters`);
    }
    if (!SAFE_NAME.test(name)) {
      fail(`${label}.name solo admite letras, números, punto, guion y guion bajo`,
        `${label}.name only allows letters, numbers, dot, hyphen and underscore`);
    }
    if (names.has(name)) {
      fail(`Nombre de frame duplicado: ${name}`, `Duplicate frame name: ${name}`);
    }
    names.add(name);
    const x = requireInteger(raw.x, `${label}.x`, `${label}.x`, 0, image.width);
    const y = requireInteger(raw.y, `${label}.y`, `${label}.y`, 0, image.height);
    const width = requireInteger(raw.width, `${label}.width`, `${label}.width`, 1, image.width);
    const height = requireInteger(raw.height, `${label}.height`, `${label}.height`, 1, image.height);
    if (x + width > image.width || y + height > image.height) {
      fail(`${label} (${x},${y},${width}x${height}) se sale de la hoja ${image.width}x${image.height}`,
        `${label} (${x},${y},${width}x${height}) exceeds the sheet ${image.width}x${image.height}`);
    }
    return {
      name,
      rect: {x, y, width, height},
      duration: requireDuration(raw.duration, `${label}.duration`, `${label}.duration`)
    };
  });
}

function buildFrames(args, image) {
  const hasList = Array.isArray(args.frames);
  const hasGrid = args.grid != null;
  if (hasList && hasGrid) fail('Usa grid o frames, no ambos', 'Use either grid or frames, not both');
  if (hasList) return {frames: buildFrameList(args.frames, image), grid: null};
  if (hasGrid) {
    const grid = readGrid(args.grid);
    return {frames: buildGridFrames(grid, image), grid};
  }
  fail('Falta grid o frames', 'grid or frames is required');
}

function gridSummary(grid) {
  if (!grid) return null;
  return {
    columns: grid.columns,
    rows: grid.rows,
    cell_width: grid.cell_width,
    cell_height: grid.cell_height,
    offset_x: grid.offset_x,
    offset_y: grid.offset_y,
    gap_x: grid.gap_x,
    gap_y: grid.gap_y,
    duration: grid.duration,
    prefix: grid.prefix
  };
}

function summarize(frames) {
  const totalDuration = Math.round(frames.reduce((sum, frame) => sum + frame.duration, 0) * 1000) / 1000;
  return {frameCount: frames.length, totalDuration};
}

function warningsFor(frames, grid, image) {
  const warnings = [];
  if (grid) {
    const coveredWidth = grid.offset_x + grid.columns * grid.cell_width + (grid.columns - 1) * grid.gap_x;
    const coveredHeight = grid.offset_y + grid.rows * grid.cell_height + (grid.rows - 1) * grid.gap_y;
    if (coveredWidth < image.width || coveredHeight < image.height) {
      warnings.push(both(
        `La rejilla no cubre toda la hoja: quedan ${image.width - coveredWidth}x${image.height - coveredHeight} px a la derecha/abajo`,
        `Grid does not cover the whole sheet: ${image.width - coveredWidth}x${image.height - coveredHeight} px left at right/bottom`));
    }
  }
  if (frames.every(frame => frame.duration === 0)) {
    warnings.push(both('Todos los frames tienen duración 0', 'Every frame has duration 0'));
  }
  return warnings;
}

function buildDocument(sheet, image, frames, grid) {
  const summary = summarize(frames);
  return {
    tool: 'sprite-sheet-cutter',
    schema_version: SCHEMA_VERSION,
    sheet,
    image: {width: image.width, height: image.height, format: image.format, bytes: image.size},
    grid: gridSummary(grid),
    frameCount: summary.frameCount,
    totalDuration: summary.totalDuration,
    frames
  };
}

function clipJson(text) {
  const bytes = utf8Bytes(text);
  if (bytes.length <= MAX_RETURN_BYTES) return {content: text, truncated: false};
  return {content: text.slice(0, MAX_RETURN_BYTES), truncated: true};
}

async function writeJson(path, document) {
  const content = `${JSON.stringify(document, null, 2)}\n`;
  if (utf8Bytes(content).length > MAX_JSON_BYTES) {
    fail('El JSON generado supera el límite de 4 MiB', 'Generated JSON exceeds the 4 MiB limit');
  }
  try {
    await chrome.antigem.writeFile({path, data: content, encoding: 'utf8'});
  } catch (error) {
    fail(`No se pudo escribir ${path}: ${error.message}`, `Could not write ${path}: ${error.message}`);
  }
}

async function backupIfExists(path, enabled) {
  if (!enabled) return null;
  try {
    await chrome.antigem.copyFile({from: path, to: `${path}.bak`});
    return `${path}.bak`;
  } catch (_) {
    return null;
  }
}

async function spriteSplit(args) {
  const sheet = normalizePath(args.sheet, 'la ruta de la hoja', 'sheet path', IMAGE_EXTENSIONS);
  const output = args.output == null || asText(args.output).trim() === '' ? null :
    normalizePath(args.output, 'la ruta de salida', 'output path', ['.json']);
  const dryRun = args.dry_run !== false;
  const backup = args.backup !== false;

  const image = await readImage(sheet);
  const built = buildFrames(args, image);
  const document = buildDocument(sheet, image, built.frames, built.grid);
  const serialized = `${JSON.stringify(document, null, 2)}\n`;
  const clipped = clipJson(serialized);
  const warnings = warningsFor(built.frames, built.grid, image);
  const preview = built.frames.slice(0, MAX_PREVIEW);

  let written = false;
  let backupPath = null;
  if (output && !dryRun) {
    backupPath = await backupIfExists(output, backup);
    await writeJson(output, document);
    written = true;
  }

  let message;
  if (dryRun) message = both(`Vista previa: ${document.frameCount} frames, nada escrito`,
    `Preview: ${document.frameCount} frames, nothing written`);
  else if (written) message = both(`Mapa de ${document.frameCount} frames escrito en ${output}`,
    `Frame map with ${document.frameCount} frames written to ${output}`);
  else message = both('Plan generado; sin output no se escribió ningún archivo',
    'Plan generated; without output no file was written');

  return {
    ok: true,
    tool: 'sprite_split',
    sheet,
    image: document.image,
    grid: document.grid,
    frameCount: document.frameCount,
    totalDuration: document.totalDuration,
    frames: preview,
    previewTruncated: document.frameCount > preview.length,
    content: clipped.content,
    contentTruncated: clipped.truncated,
    warnings,
    output,
    dry_run: dryRun,
    written,
    backup: backupPath,
    message
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    if (message.tool !== 'sprite_split') throw new Error(`Unknown tool: ${message.tool}`);
    return await spriteSplit(message.args || {});
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{type: 'text', text: error && error.message ? error.message : String(error)}]
  }));
  return true;
});
