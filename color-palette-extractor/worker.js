'use strict';

// color-palette-extractor — paleta dominante y tokens con contraste WCAG.
// Sin red ni librerías. PNG 8-bit se decodifica en JS puro; JPEG/WebP usan
// createImageBitmap/OffscreenCanvas cuando el entorno los ofrece.

const SCHEMA_VERSION = 1;
const MAX_IMAGE_BYTES = 24 * 1024 * 1024; // 24 MiB
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024; // 4 MiB
const MAX_RETURN_BYTES = 64 * 1024; // 64 KiB
const MAX_PIXELS = 8 * 1024 * 1024;
const MAX_COLORS = 12;
const MAX_CLUSTERS = 64;
const BIN_SHIFT = 4; // 4 bits por canal -> 4096 bins
const MERGE_DISTANCE = 38; // distancia RGB para agrupar bins parecidos
const MIN_ALPHA = 128;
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

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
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

function detectFormat(data) {
  if (startsWithBytes(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (data[0] === 0xff && data[1] === 0xd8) return 'jpeg';
  if (data.length >= 12 && data[0] === 0x52 && data[1] === 0x49 && data[2] === 0x46 && data[3] === 0x46 &&
    data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50) return 'webp';
  fail('Formato no soportado: usa PNG, JPEG o WebP', 'Unsupported format: use PNG, JPEG or WebP');
}

function chunkType(data, offset) {
  return String.fromCharCode(data[offset], data[offset + 1], data[offset + 2], data[offset + 3]);
}

function concatBytes(chunks) {
  const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function parsePng(data) {
  let position = 8;
  let header = null;
  let palette = null;
  let transparency = null;
  const idat = [];
  while (position + 8 <= data.length) {
    const length = u32be(data, position);
    if (length > data.length || position + 12 + length > data.length) {
      fail('PNG truncado: chunk incompleto', 'Truncated PNG: incomplete chunk');
    }
    const type = chunkType(data, position + 4);
    const payload = data.subarray(position + 8, position + 8 + length);
    if (type === 'IHDR') {
      if (payload.length < 13) fail('PNG truncado: IHDR incompleto', 'Truncated PNG: incomplete IHDR');
      header = {
        width: u32be(payload, 0),
        height: u32be(payload, 4),
        bitDepth: payload[8],
        colorType: payload[9],
        compression: payload[10],
        filter: payload[11],
        interlace: payload[12]
      };
    } else if (type === 'PLTE') {
      palette = payload;
    } else if (type === 'tRNS') {
      transparency = payload;
    } else if (type === 'IDAT') {
      idat.push(payload);
    } else if (type === 'IEND') {
      break;
    }
    position += 12 + length;
  }
  if (!header) fail('PNG sin IHDR', 'PNG without IHDR');
  if (!header.width || !header.height) fail('PNG con dimensiones inválidas', 'PNG with invalid dimensions');
  if (header.compression !== 0) fail('Compresión PNG no soportada', 'Unsupported PNG compression');
  if (header.interlace !== 0) fail('PNG entrelazado: conviértelo a PNG progresivo/no entrelazado', 'Interlaced PNG: convert it to a non-interlaced PNG');
  if (header.bitDepth !== 8) fail(`PNG de ${header.bitDepth} bits: se admiten 8 bits`, `PNG at ${header.bitDepth} bits: 8 bits supported`);
  if (![0, 2, 3, 4, 6].includes(header.colorType)) fail(`Tipo de color PNG no soportado: ${header.colorType}`, `Unsupported PNG color type: ${header.colorType}`);
  if (header.colorType === 3 && !palette) fail('PNG indexado sin PLTE', 'Indexed PNG without PLTE');
  if (!idat.length) fail('PNG sin datos IDAT', 'PNG without IDAT data');
  return {header, palette, transparency, idat: concatBytes(idat)};
}

async function inflateBytes(data) {
  if (typeof DecompressionStream === 'undefined') {
    fail('Este entorno no puede descomprimir PNG; convierte la imagen a JPEG/WebP o usa la receta del terminal',
      'This environment cannot inflate PNG; convert the image to JPEG/WebP or use the terminal recipe');
  }
  try {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'));
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  } catch (error) {
    fail(`No se pudo descomprimir el PNG: ${error.message}`,
      `Could not inflate the PNG: ${error.message}`);
  }
}

function paeth(left, up, upLeft) {
  const estimate = left + up - upLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upLeftDistance = Math.abs(estimate - upLeft);
  if (leftDistance <= upDistance && leftDistance <= upLeftDistance) return left;
  if (upDistance <= upLeftDistance) return up;
  return upLeft;
}

function createStats() {
  return {bins: new Map(), total: 0};
}

function addPixel(stats, red, green, blue, alpha) {
  if (alpha < MIN_ALPHA) return;
  const key = ((red >> BIN_SHIFT) << 8) | ((green >> BIN_SHIFT) << 4) | (blue >> BIN_SHIFT);
  let bin = stats.bins.get(key);
  if (!bin) {
    bin = {count: 0, red: 0, green: 0, blue: 0};
    stats.bins.set(key, bin);
  }
  bin.count++;
  bin.red += red;
  bin.green += green;
  bin.blue += blue;
  stats.total++;
}

async function analyzePng(data) {
  const png = parsePng(data);
  const {width, height, colorType} = png.header;
  if (width * height > MAX_PIXELS) {
    fail(`La imagen tiene ${width * height} píxeles; el máximo es ${MAX_PIXELS}. Redúcela antes de extraer la paleta.`,
      `Image has ${width * height} pixels; the maximum is ${MAX_PIXELS}. Resize it before extracting the palette.`);
  }
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4;
  const rowBytes = width * channels;
  const raw = await inflateBytes(png.idat);
  const expected = (rowBytes + 1) * height;
  if (raw.length < expected) fail('PNG truncado: faltan datos de píxeles', 'Truncated PNG: missing pixel data');

  const stats = createStats();
  const previous = new Uint8Array(rowBytes);
  const row = new Uint8Array(rowBytes);
  let position = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[position++];
    row.set(raw.subarray(position, position + rowBytes));
    position += rowBytes;
    for (let index = 0; index < rowBytes; index++) {
      const left = index >= channels ? row[index - channels] : 0;
      const up = previous[index];
      const upLeft = index >= channels ? previous[index - channels] : 0;
      if (filter === 1) row[index] = (row[index] + left) & 0xff;
      else if (filter === 2) row[index] = (row[index] + up) & 0xff;
      else if (filter === 3) row[index] = (row[index] + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) row[index] = (row[index] + paeth(left, up, upLeft)) & 0xff;
      else if (filter !== 0) fail(`Filtro PNG no soportado: ${filter}`, `Unsupported PNG filter: ${filter}`);
    }
    for (let x = 0; x < width; x++) {
      const offset = x * channels;
      if (colorType === 0) {
        addPixel(stats, row[offset], row[offset], row[offset], 255);
      } else if (colorType === 2) {
        addPixel(stats, row[offset], row[offset + 1], row[offset + 2], 255);
      } else if (colorType === 3) {
        const index = row[offset];
        if (index * 3 + 2 >= png.palette.length) fail('Índice de paleta PNG fuera de rango', 'PNG palette index out of range');
        const alpha = png.transparency && index < png.transparency.length ? png.transparency[index] : 255;
        addPixel(stats, png.palette[index * 3], png.palette[index * 3 + 1], png.palette[index * 3 + 2], alpha);
      } else if (colorType === 4) {
        addPixel(stats, row[offset], row[offset], row[offset], row[offset + 1]);
      } else {
        addPixel(stats, row[offset], row[offset + 1], row[offset + 2], row[offset + 3]);
      }
    }
    previous.set(row);
  }
  return {width, height, format: 'png', stats};
}

function analyzeRgba(data, width, height, format) {
  const stats = createStats();
  const total = width * height;
  const step = Math.max(1, Math.floor(total / 2000000));
  for (let pixel = 0; pixel < total; pixel += step) {
    const offset = pixel * 4;
    addPixel(stats, data[offset], data[offset + 1], data[offset + 2], data[offset + 3]);
  }
  return {width, height, format, stats};
}

async function analyzeWithCanvas(data, mime, format) {
  if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') {
    fail('JPEG/WebP necesita createImageBitmap y OffscreenCanvas; convierte a PNG o usa la receta del terminal',
      'JPEG/WebP needs createImageBitmap and OffscreenCanvas; convert to PNG or use the terminal recipe');
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(new Blob([data], {type: mime}));
  } catch (error) {
    fail(`No se pudo decodificar la imagen: ${error.message}`,
      `Could not decode the image: ${error.message}`);
  }
  if (bitmap.width * bitmap.height > MAX_PIXELS) {
    bitmap.close();
    fail(`La imagen tiene ${bitmap.width * bitmap.height} píxeles; el máximo es ${MAX_PIXELS}. Redúcela antes de extraer la paleta.`,
      `Image has ${bitmap.width * bitmap.height} pixels; the maximum is ${MAX_PIXELS}. Resize it before extracting the palette.`);
  }
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d', {willReadFrequently: true});
  if (!context) {
    bitmap.close();
    fail('El canvas no pudo crear un contexto 2D', 'The canvas could not create a 2D context');
  }
  context.drawImage(bitmap, 0, 0);
  const imageData = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  const width = bitmap.width;
  const height = bitmap.height;
  bitmap.close();
  return analyzeRgba(imageData, width, height, format);
}

async function analyzeImage(data) {
  const format = detectFormat(data);
  if (format === 'png') {
    try {
      return await analyzePng(data);
    } catch (pngError) {
      if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') throw pngError;
      try {
        return await analyzeWithCanvas(data, 'image/png', 'png');
      } catch (_) {
        throw pngError;
      }
    }
  }
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/webp';
  return await analyzeWithCanvas(data, mime, format);
}

function colorDistance(left, right) {
  const red = left.red - right.red;
  const green = left.green - right.green;
  const blue = left.blue - right.blue;
  return Math.sqrt(red * red + green * green + blue * blue);
}

function rgbToHsl(red, green, blue) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  if (max === min) return {hue: 0, saturation: 0, lightness};
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue;
  if (max === r) hue = (g - b) / delta + (g < b ? 6 : 0);
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return {hue: hue * 60, saturation, lightness};
}

function rgbToHex(red, green, blue) {
  return `#${[red, green, blue].map(value => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function parseHex(value) {
  const raw = asText(value).trim();
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return {
      red: parseInt(raw[1] + raw[1], 16),
      green: parseInt(raw[2] + raw[2], 16),
      blue: parseInt(raw[3] + raw[3], 16)
    };
  }
  if (/^#[0-9a-f]{6}$/i.test(raw)) {
    return {
      red: parseInt(raw.slice(1, 3), 16),
      green: parseInt(raw.slice(3, 5), 16),
      blue: parseInt(raw.slice(5, 7), 16)
    };
  }
  fail(`Color hexadecimal inválido: ${raw}`, `Invalid hex color: ${raw}`);
}

function channelLuminance(value) {
  const channel = value / 255;
  return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function relativeLuminance(color) {
  return 0.2126 * channelLuminance(color.red) + 0.7152 * channelLuminance(color.green) + 0.0722 * channelLuminance(color.blue);
}

function contrastRatio(left, right) {
  const first = relativeLuminance(left);
  const second = relativeLuminance(right);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

function wcag(ratio) {
  return {
    ratio: round(ratio, 2),
    aa: ratio >= 4.5,
    aaa: ratio >= 7,
    aaLarge: ratio >= 3,
    aaaLarge: ratio >= 4.5
  };
}

function bestTextOn(color) {
  const black = {red: 0, green: 0, blue: 0};
  const white = {red: 255, green: 255, blue: 255};
  return contrastRatio(color, black) >= contrastRatio(color, white) ? '#000000' : '#FFFFFF';
}

function buildPalette(stats, requested) {
  if (!stats.total) fail('No hay píxeles opacos para analizar', 'There are no opaque pixels to analyze');
  const bins = [...stats.bins.values()].sort((left, right) => right.count - left.count);

  const clusters = [];
  for (const bin of bins) {
    const average = {
      red: bin.red / bin.count,
      green: bin.green / bin.count,
      blue: bin.blue / bin.count
    };
    let nearest = null;
    let nearestDistance = Infinity;
    for (const cluster of clusters) {
      const distance = colorDistance(average, {
        red: cluster.red / cluster.count,
        green: cluster.green / cluster.count,
        blue: cluster.blue / cluster.count
      });
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = cluster;
      }
    }
    if (nearest && (nearestDistance <= MERGE_DISTANCE || clusters.length >= MAX_CLUSTERS)) {
      nearest.count += bin.count;
      nearest.red += bin.red;
      nearest.green += bin.green;
      nearest.blue += bin.blue;
    } else {
      clusters.push({count: bin.count, red: bin.red, green: bin.green, blue: bin.blue});
    }
  }

  clusters.sort((left, right) => right.count - left.count);
  return clusters.slice(0, requested).map(cluster => {
    const color = {
      red: clamp(Math.round(cluster.red / cluster.count), 0, 255),
      green: clamp(Math.round(cluster.green / cluster.count), 0, 255),
      blue: clamp(Math.round(cluster.blue / cluster.count), 0, 255)
    };
    const hsl = rgbToHsl(color.red, color.green, color.blue);
    return {
      hex: rgbToHex(color.red, color.green, color.blue),
      rgb: color,
      count: cluster.count,
      percentage: round((cluster.count / stats.total) * 100, 1),
      luminance: round(relativeLuminance(color), 3),
      saturation: round(hsl.saturation, 3),
      hue: round(hsl.hue, 0)
    };
  });
}

function hueDistance(left, right) {
  const difference = Math.abs(left - right) % 360;
  return difference > 180 ? 360 - difference : difference;
}

function roleScore(color) {
  return color.saturation * 0.55 +
    (1 - Math.abs(color.luminance - 0.5)) * 0.3 +
    Math.min(color.percentage, 40) / 40 * 0.15 -
    (color.luminance > 0.9 ? 0.2 : 0);
}

function assignRoles(palette, warnings) {
  const dominant = palette[0];
  const neutral = palette.slice(0, Math.min(10, palette.length))
    .filter(color => color.saturation < 0.22 && (color.luminance >= 0.7 || color.luminance <= 0.22))
    .sort((left, right) => right.count - left.count)[0];
  const surface = neutral || dominant;
  const others = palette.filter(color => color.hex !== surface.hex);
  const ranked = [...others].sort((left, right) => roleScore(right) - roleScore(left));
  const primary = ranked[0] || dominant;
  const accent = ranked.find(color => color.hex !== primary.hex && hueDistance(color.hue, primary.hue) >= 20) ||
    ranked.find(color => color.hex !== primary.hex) ||
    dominant;
  const onSurface = bestTextOn(surface.rgb);
  const onPrimary = bestTextOn(primary.rgb);
  if (palette.length === 1) {
    warnings.push(both('La imagen tiene un solo color dominante; los roles comparten el mismo tono',
      'The image has a single dominant color; roles share the same tone'));
  }
  if (Math.max(...palette.map(color => color.saturation)) < 0.12) {
    warnings.push(both('La imagen es casi gris; primary y accent tendrán poca saturación',
      'The image is almost gray; primary and accent will have little saturation'));
  }
  return {
    dominant,
    surface,
    primary,
    accent,
    on_surface: onSurface,
    on_primary: onPrimary
  };
}

function buildContrast(roles) {
  const primaryRgb = roles.primary.rgb;
  const surfaceRgb = roles.surface.rgb;
  const accentRgb = roles.accent.rgb;
  const onSurfaceRgb = parseHex(roles.on_surface);
  const onPrimaryRgb = parseHex(roles.on_primary);
  return {
    primary_on_surface: wcag(contrastRatio(primaryRgb, surfaceRgb)),
    accent_on_surface: wcag(contrastRatio(accentRgb, surfaceRgb)),
    on_surface_on_surface: wcag(contrastRatio(onSurfaceRgb, surfaceRgb)),
    on_primary_on_primary: wcag(contrastRatio(onPrimaryRgb, primaryRgb)),
    dominant_on_surface: wcag(contrastRatio(roles.dominant.rgb, surfaceRgb))
  };
}

function tokensFor(roles) {
  return {
    primary: roles.primary.hex,
    on_primary: roles.on_primary,
    surface: roles.surface.hex,
    on_surface: roles.on_surface,
    accent: roles.accent.hex,
    dominant: roles.dominant.hex
  };
}

function cssFor(tokens) {
  return [
    ':root {',
    `  --color-primary: ${tokens.primary};`,
    `  --color-on-primary: ${tokens.on_primary};`,
    `  --color-surface: ${tokens.surface};`,
    `  --color-on-surface: ${tokens.on_surface};`,
    `  --color-accent: ${tokens.accent};`,
    `  --color-dominant: ${tokens.dominant};`,
    '}',
    ''
  ].join('\n');
}

function warningsFor(contrast) {
  const warnings = [];
  for (const [name, value] of Object.entries(contrast)) {
    if (!value.aa) {
      warnings.push(both(`${name} no alcanza WCAG AA (${value.ratio}:1); usa texto grande o ajusta los colores`,
        `${name} does not reach WCAG AA (${value.ratio}:1); use large text or adjust the colors`));
    }
  }
  return warnings;
}

async function readImage(path) {
  let stat;
  try {
    stat = await chrome.antigem.stat({path});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  if (!stat.isFile) fail('La ruta debe ser un archivo', 'Path must be a file');
  if (!stat.size) fail('El archivo está vacío', 'File is empty');
  if (stat.size > MAX_IMAGE_BYTES) {
    fail(`La imagen supera el límite de ${MAX_IMAGE_BYTES / (1024 * 1024)} MiB`,
      `Image exceeds the ${MAX_IMAGE_BYTES / (1024 * 1024)} MiB limit`);
  }
  let base64;
  try {
    base64 = await chrome.antigem.readFile({path, encoding: 'base64'});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  const data = base64ToBytes(base64);
  if (data.length !== stat.size) fail('El tamaño leído no coincide con el archivo', 'Read size does not match the file');
  return {data, size: stat.size};
}

function clip(text) {
  const bytes = utf8Bytes(text);
  return {content: bytes.length > MAX_RETURN_BYTES ? asText(text).slice(0, MAX_RETURN_BYTES) : text, truncated: bytes.length > MAX_RETURN_BYTES};
}

async function writeText(path, text, labelEs, labelEn) {
  const bytes = utf8Bytes(text).length;
  if (bytes > MAX_OUTPUT_BYTES) fail(`El archivo ${labelEs} supera ${MAX_OUTPUT_BYTES / (1024 * 1024)} MiB`,
    `${labelEn} exceeds ${MAX_OUTPUT_BYTES / (1024 * 1024)} MiB`);
  try {
    await chrome.antigem.writeFile({path, data: text, encoding: 'utf8'});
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

async function paletteExtract(args) {
  const imagePath = normalizePath(args.image, 'la ruta de la imagen', 'image path', IMAGE_EXTENSIONS);
  const output = args.output == null || asText(args.output).trim() === '' ? null :
    normalizePath(args.output, 'la ruta JSON de salida', 'JSON output path', ['.json']);
  const cssOutput = args.css_output == null || asText(args.css_output).trim() === '' ? null :
    normalizePath(args.css_output, 'la ruta CSS de salida', 'CSS output path', ['.css']);
  const requested = clamp(Math.round(Number(args.colors == null ? 6 : args.colors)) || 6, 2, MAX_COLORS);
  const dryRun = args.dry_run !== false;
  const backup = args.backup !== false;

  const loaded = await readImage(imagePath);
  const analysis = await analyzeImage(loaded.data);
  const palette = buildPalette(analysis.stats, requested);
  const baseWarnings = [];
  const roles = assignRoles(palette, baseWarnings);
  const tokens = tokensFor(roles);
  const contrast = buildContrast(roles);
  const warnings = baseWarnings.concat(warningsFor(contrast));
  const document = {
    tool: 'color-palette-extractor',
    schema_version: SCHEMA_VERSION,
    image: {
      path: imagePath,
      width: analysis.width,
      height: analysis.height,
      format: analysis.format,
      bytes: loaded.size,
      opaque_pixels: analysis.stats.total
    },
    requested_colors: requested,
    colors: palette,
    tokens,
    contrast,
    css: cssFor(tokens),
    warnings
  };
  const json = `${JSON.stringify(document, null, 2)}\n`;
  const clipped = clip(json);

  const written = {json: false, css: false};
  const backups = {json: null, css: null};
  if (!dryRun) {
    if (output) {
      backups.json = await backupIfExists(output, backup);
      await writeText(output, json, 'JSON', 'JSON');
      written.json = true;
    }
    if (cssOutput) {
      backups.css = await backupIfExists(cssOutput, backup);
      await writeText(cssOutput, document.css, 'CSS', 'CSS');
      written.css = true;
    }
  }

  let message;
  if (dryRun) message = both(`Vista previa: ${palette.length} colores, nada escrito`,
    `Preview: ${palette.length} colors, nothing written`);
  else if (written.json || written.css) message = both(
    `Paleta escrita${written.json ? ` (JSON: ${output})` : ''}${written.css ? ` (CSS: ${cssOutput})` : ''}`,
    `Palette written${written.json ? ` (JSON: ${output})` : ''}${written.css ? ` (CSS: ${cssOutput})` : ''}`);
  else message = both('Vista generada; sin output no se escribió ningún archivo',
    'View generated; without output no file was written');

  return {
    ok: true,
    tool: 'palette_extract',
    image: document.image,
    requested_colors: requested,
    colors: palette,
    tokens,
    contrast,
    css: document.css,
    warnings,
    content: clipped.content,
    contentTruncated: clipped.truncated,
    outputs: {json: output, css: cssOutput},
    dry_run: dryRun,
    written,
    backups,
    message
  };
}

async function paletteCheck(args) {
  const foreground = parseHex(args.foreground);
  const background = parseHex(args.background);
  const value = wcag(contrastRatio(foreground, background));
  return {
    ok: true,
    tool: 'palette_check',
    foreground: rgbToHex(foreground.red, foreground.green, foreground.blue),
    background: rgbToHex(background.red, background.green, background.blue),
    ...value,
    readable: value.aa || value.aaLarge,
    message: both(
      `Contraste ${value.ratio}:1 — AA ${value.aa ? 'sí' : 'no'}, AAA ${value.aaa ? 'sí' : 'no'}`,
      `Contrast ${value.ratio}:1 — AA ${value.aa ? 'yes' : 'no'}, AAA ${value.aaa ? 'yes' : 'no'}`)
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    if (message.tool === 'palette_extract') return await paletteExtract(message.args || {});
    if (message.tool === 'palette_check') return await paletteCheck(message.args || {});
    throw new Error(`Unknown tool: ${message.tool}`);
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{type: 'text', text: error && error.message ? error.message : String(error)}]
  }));
  return true;
});
