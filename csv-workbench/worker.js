'use strict';

// csv-workbench — limpieza declarativa de CSV local, con vista previa y backup.
// Sin red ni librerías: solo chrome.antigem (permiso antigemFiles) y JavaScript puro.
// El parser respeta comillas, comas y saltos de línea dentro de campos.

const MAX_INPUT_BYTES = 16 * 1024 * 1024; // 16 MiB
const MAX_OUTPUT_BYTES = 32 * 1024 * 1024; // 32 MiB
const MAX_RETURN_BYTES = 64 * 1024; // 64 KiB
const MAX_ROWS = 100000;
const MAX_COLUMNS = 1000;
const MAX_PROFILE_COLUMNS = 100;
const MAX_PROFILE_DISTINCT = 1000;
const MAX_RULES = 20;
const MAX_RULE_COLUMNS = 100;
const MAX_SPLIT_INTO = 50;
const MAX_KEYS = 10;
const MAX_DROPPED_TRACK = 200;
const MAX_DIFF_SAMPLE = 5;
const MAX_SAMPLE_ROWS = 20;
const MAX_CELL_PREVIEW = 500;
const MAX_REGEX_LENGTH = 200;

const DELIMITERS = [',', ';', '\t', '|'];
const HEADER_MODES = ['keep', 'trim', 'lower', 'upper', 'slug'];
const RAGGED_MODES = ['pad', 'truncate', 'error'];
const FILTER_OPERATORS = [
  'equals', 'not_equals', 'contains', 'not_contains', 'starts_with', 'ends_with',
  'regex', 'empty', 'not_empty', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in'
];

function asText(value) {
  return value == null ? '' : String(value);
}

function both(es, en) {
  return `${es} / ${en}`;
}

function fail(es, en) {
  throw new Error(both(es, en));
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function utf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(asText(text));
  const escaped = unescape(encodeURIComponent(asText(text)));
  const output = new Uint8Array(escaped.length);
  for (let index = 0; index < escaped.length; index++) output[index] = escaped.charCodeAt(index) & 0xff;
  return output;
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

function truncateText(text, limit) {
  const value = asText(text);
  if (utf8Bytes(value).length <= limit) return {text: value, truncated: false};
  return {text: value.slice(0, limit), truncated: true};
}

function truncateCell(value, limit) {
  const text = asText(value);
  if (text.length <= limit) return text;
  return `${text.slice(0, Math.max(0, limit - 1))}…`;
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(number)));
}

function normalizePath(value, labelEs, labelEn) {
  const raw = asText(value).trim();
  if (!raw) fail(`Falta ${labelEs}`, `${labelEn} is required`);
  if (raw.includes('..')) fail(`${labelEs} no puede contener ..`, `${labelEn} cannot contain ..`);
  if (!/^(~\/|\/sdcard\/|\/data\/)/.test(raw)) {
    fail(`${labelEs} debe empezar por ~/, /sdcard/ o /data/`,
      `${labelEn} must start with ~/, /sdcard/ or /data/`);
  }
  if (!/\.(csv|tsv)$/i.test(raw)) {
    fail(`${labelEs} debe terminar en .csv o .tsv`, `${labelEn} must end in .csv or .tsv`);
  }
  return raw;
}

function normalizeOutputPath(value, labelEs, labelEn, allowJson) {
  const raw = asText(value).trim();
  if (!raw) fail(`Falta ${labelEs}`, `${labelEn} is required`);
  if (raw.includes('..')) fail(`${labelEs} no puede contener ..`, `${labelEn} cannot contain ..`);
  if (!/^(~\/|\/sdcard\/|\/data\/)/.test(raw)) {
    fail(`${labelEs} debe empezar por ~/, /sdcard/ o /data/`,
      `${labelEn} must start with ~/, /sdcard/ or /data/`);
  }
  if (allowJson && !/\.(csv|tsv|json)$/i.test(raw)) {
    fail(`${labelEs} debe terminar en .csv, .tsv o .json`,
      `${labelEn} must end in .csv, .tsv or .json`);
  }
  if (!allowJson && !/\.json$/i.test(raw)) {
    fail(`${labelEs} debe terminar en .json`, `${labelEn} must end in .json`);
  }
  return raw;
}

function normalizeDelimiter(value) {
  const raw = asText(value).trim();
  const lower = raw.toLowerCase();
  if (!raw || lower === 'auto') return 'auto';
  if (lower === 'tab' || lower === 'tabulador' || raw === '\\t' || raw === '\t') return '\t';
  if (lower === 'comma' || lower === 'coma') return ',';
  if (lower === 'semicolon' || lower === 'punto y coma') return ';';
  if (lower === 'pipe' || lower === 'barra' || lower === 'barra vertical') return '|';
  if (raw.length === 1 && DELIMITERS.includes(raw)) return raw;
  fail('Delimitador no soportado; usa auto, coma, punto y coma, tabulador o barra',
    'Unsupported delimiter; use auto, comma, semicolon, tab or pipe');
}

function delimiterLabel(character) {
  if (character === ',') return 'comma';
  if (character === ';') return 'semicolon';
  if (character === '\t') return 'tab';
  if (character === '|') return 'pipe';
  return 'unknown';
}

function normalizeHeaderMode(value) {
  const mode = asText(value).trim().toLowerCase();
  if (!mode) return 'trim';
  if (!HEADER_MODES.includes(mode)) {
    fail(`header_mode no válido: ${mode}; usa ${HEADER_MODES.join(', ')}`,
      `Invalid header_mode: ${mode}; use ${HEADER_MODES.join(', ')}`);
  }
  return mode;
}

function normalizeRaggedMode(value) {
  const mode = asText(value).trim().toLowerCase();
  if (!mode) return 'pad';
  if (!RAGGED_MODES.includes(mode)) {
    fail(`on_ragged no válido: ${mode}; usa ${RAGGED_MODES.join(', ')}`,
      `Invalid on_ragged: ${mode}; use ${RAGGED_MODES.join(', ')}`);
  }
  return mode;
}

function detectBom(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return 'utf-8';
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
  return null;
}

function decodeWith(label, bytes, fatal) {
  if (typeof TextDecoder === 'undefined') {
    fail('Este entorno no puede decodificar texto', 'This environment cannot decode text');
  }
  return new TextDecoder(label, {fatal: fatal === true}).decode(bytes);
}

function decodeBytes(bytes, requestedEncoding) {
  const requested = asText(requestedEncoding).trim().toLowerCase() || 'auto';
  const bom = detectBom(bytes);
  let used = requested;
  let fallback = false;
  let text;

  if (requested === 'auto') {
    if (bom === 'utf-8') {
      used = 'utf-8';
      text = decodeWith('utf-8', bytes, false);
    } else if (bom === 'utf-16le') {
      used = 'utf-16le';
      text = decodeWith('utf-16le', bytes, false);
    } else if (bom === 'utf-16be') {
      used = 'utf-16be';
      text = decodeWith('utf-16be', bytes, false);
    } else {
      try {
        used = 'utf-8';
        text = decodeWith('utf-8', bytes, true);
      } catch (_) {
        fallback = true;
        try {
          used = 'windows-1252';
          text = decodeWith('windows-1252', bytes, false);
        } catch (_) {
          used = 'iso-8859-1';
          text = decodeWith('iso-8859-1', bytes, false);
        }
      }
    }
  } else {
    if (!['utf-8', 'utf-16le', 'utf-16be', 'windows-1252', 'iso-8859-1'].includes(requested)) {
      fail(`Codificación no soportada: ${requested}`, `Unsupported encoding: ${requested}`);
    }
    used = requested;
    try {
      text = decodeWith(requested, bytes, requested === 'utf-8');
    } catch (error) {
      fail(`No se pudo decodificar como ${requested}: ${error.message}`,
        `Could not decode as ${requested}: ${error.message}`);
    }
  }

  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return {text, requested, used, bom, fallback};
}

function detectNewline(text) {
  const crlf = (text.match(/\r\n/g) || []).length;
  const withoutCrlf = text.replace(/\r\n/g, '');
  const lf = (withoutCrlf.match(/\n/g) || []).length;
  const cr = (withoutCrlf.match(/\r/g) || []).length;
  const kinds = [crlf, lf, cr].filter(count => count > 0).length;
  if (kinds === 0) return {style: 'none', crlf, lf, cr};
  if (kinds > 1) return {style: 'mixed', crlf, lf, cr};
  return {style: crlf ? 'crlf' : lf ? 'lf' : 'cr', crlf, lf, cr};
}

function countOutsideQuotes(line, delimiter) {
  let count = 0;
  let inQuotes = false;
  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (character === '"') {
      if (inQuotes && line[index + 1] === '"') index++;
      else inQuotes = !inQuotes;
    } else if (!inQuotes && character === delimiter) {
      count++;
    }
  }
  return count;
}

function sniffDelimiter(text) {
  const lines = text.split(/\r\n|\n|\r/).filter(line => line.length > 0).slice(0, 30);
  if (lines.length === 0) return {delimiter: ',', found: false};
  let best = {delimiter: ',', found: false, score: 0};
  for (const candidate of DELIMITERS) {
    const counts = lines.map(line => countOutsideQuotes(line, candidate)).filter(count => count > 0);
    if (counts.length === 0) continue;
    const frequency = new Map();
    for (const count of counts) frequency.set(count, (frequency.get(count) || 0) + 1);
    let modeValue = 0;
    let modeFrequency = 0;
    for (const [value, times] of frequency) {
      if (times > modeFrequency || (times === modeFrequency && value > modeValue)) {
        modeFrequency = times;
        modeValue = value;
      }
    }
    const coverage = counts.length / lines.length;
    const score = modeFrequency * 100 + modeValue * 10 + coverage;
    if (score > best.score) best = {delimiter: candidate, found: true, score};
  }
  return best;
}

function stripSepDirective(text) {
  const match = /^sep=([,;|\t])(?:\r\n|\n|\r)/.exec(text);
  if (!match) return {text, delimiter: null, directive: false};
  return {text: text.slice(match[0].length), delimiter: match[1], directive: true};
}

function parseCsv(text, delimiter) {
  const records = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let afterQuote = false;
  let fieldStarted = false;
  let line = 1;
  let rowStart = 1;
  let blankLines = 0;

  const pushRecord = () => {
    records.push({values: row, row: rowStart});
    if (records.length > MAX_ROWS + 1) {
      fail(`El CSV supera el límite de ${MAX_ROWS} filas`,
        `CSV exceeds the ${MAX_ROWS} row limit`);
    }
    row = [];
    field = '';
    fieldStarted = false;
    afterQuote = false;
    rowStart = line;
  };

  for (let index = 0; index < text.length; index++) {
    const character = text[index];

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          inQuotes = false;
          afterQuote = true;
        }
      } else if (character === '\r') {
        if (text[index + 1] === '\n') {
          field += '\r\n';
          index++;
        } else {
          field += '\r';
        }
        line++;
      } else if (character === '\n') {
        field += '\n';
        line++;
      } else {
        field += character;
      }
      continue;
    }

    if (afterQuote) {
      if (character === delimiter) {
        row.push(field);
        field = '';
        fieldStarted = false;
        afterQuote = false;
      } else if (character === '\r' || character === '\n') {
        if (character === '\r' && text[index + 1] === '\n') index++;
        row.push(field);
        pushRecord();
        line++;
        rowStart = line;
      } else if (character === ' ' || character === '\t') {
        // Espacios después de la comilla de cierre no forman parte del valor.
      } else {
        fail(`Carácter inesperado tras una comilla en la línea ${line}: ${character}`,
          `Unexpected character after a quote on line ${line}: ${character}`);
      }
      continue;
    }

    if (character === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
    } else if (character === delimiter) {
      row.push(field);
      if (row.length > MAX_COLUMNS) {
        fail(`La fila de la línea ${rowStart} supera ${MAX_COLUMNS} columnas`,
          `The row on line ${rowStart} exceeds ${MAX_COLUMNS} columns`);
      }
      field = '';
      fieldStarted = false;
    } else if (character === '\r' || character === '\n') {
      if (character === '\r' && text[index + 1] === '\n') index++;
      const blank = !fieldStarted && row.length === 0 && field.length === 0 && !afterQuote;
      if (blank) {
        blankLines++;
      } else {
        row.push(field);
        if (row.length > MAX_COLUMNS) {
          fail(`La fila de la línea ${rowStart} supera ${MAX_COLUMNS} columnas`,
            `The row on line ${rowStart} exceeds ${MAX_COLUMNS} columns`);
        }
        pushRecord();
      }
      row = [];
      field = '';
      fieldStarted = false;
      afterQuote = false;
      line++;
      rowStart = line;
    } else {
      field += character;
      fieldStarted = true;
    }
  }

  if (inQuotes) {
    fail(`Comilla sin cerrar en la fila que empieza en la línea ${rowStart}`,
      `Unclosed quote in the row starting on line ${rowStart}`);
  }
  if (afterQuote || fieldStarted || row.length > 0 || field.length > 0) {
    row.push(field);
    if (row.length > MAX_COLUMNS) {
      fail(`La fila de la línea ${rowStart} supera ${MAX_COLUMNS} columnas`,
        `The row on line ${rowStart} exceeds ${MAX_COLUMNS} columns`);
    }
    pushRecord();
  }

  return {records, blankLines};
}

function slugify(value) {
  const text = asText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return text;
}

function normalizeHeader(raw, index, mode, prefix) {
  let name = asText(raw).replace(/^\uFEFF/, '').trim();
  if (mode === 'lower') name = name.toLowerCase();
  else if (mode === 'upper') name = name.toUpperCase();
  else if (mode === 'slug') name = slugify(name);
  if (!name) name = `column_${index + 1}`;
  if (prefix) name = `${prefix}${name}`;
  return name;
}

function uniqueHeaders(names) {
  const used = new Set();
  const output = [];
  for (let index = 0; index < names.length; index++) {
    const base = asText(names[index]) || `column_${index + 1}`;
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}_${suffix}`;
      suffix++;
    }
    used.add(candidate);
    output.push(candidate);
  }
  return output;
}

function prepareTable(parsed, options) {
  if (parsed.records.length === 0) {
    fail('El CSV no contiene filas', 'The CSV contains no rows');
  }

  const hasHeader = options.hasHeader;
  const rawHeaderRow = hasHeader ? parsed.records[0].values : null;
  const dataRecords = hasHeader ? parsed.records.slice(1) : parsed.records;
  if (dataRecords.length > MAX_ROWS) {
    fail(`El CSV supera el límite de ${MAX_ROWS} filas de datos`,
      `CSV exceeds the ${MAX_ROWS} data row limit`);
  }

  let baseHeaders;
  if (hasHeader) {
    baseHeaders = rawHeaderRow.map((value, index) =>
      normalizeHeader(value, index, options.headerMode, options.headerPrefix));
  } else {
    let width = 0;
    for (const record of dataRecords) width = Math.max(width, record.values.length);
    if (width === 0) width = 1;
    baseHeaders = Array.from({length: width}, (_, index) =>
      normalizeHeader(`column_${index + 1}`, index, options.headerMode, options.headerPrefix));
  }

  let maximumWidth = baseHeaders.length;
  for (const record of dataRecords) maximumWidth = Math.max(maximumWidth, record.values.length);
  if (maximumWidth > MAX_COLUMNS) {
    fail(`El CSV supera el límite de ${MAX_COLUMNS} columnas`,
      `CSV exceeds the ${MAX_COLUMNS} column limit`);
  }

  const missingRows = dataRecords.filter(record => record.values.length < baseHeaders.length).length;
  const extraRows = dataRecords.filter(record => record.values.length > baseHeaders.length).length;
  const warnings = [];
  const generatedColumns = [];

  if (options.onRagged === 'error') {
    const mismatch = dataRecords.find(record => record.values.length !== baseHeaders.length);
    if (mismatch) {
      fail(`La fila de la línea ${mismatch.row} tiene ${mismatch.values.length} campos y la cabecera ${baseHeaders.length}; usa on_ragged pad o truncate`,
        `The row on line ${mismatch.row} has ${mismatch.values.length} fields and the header has ${baseHeaders.length}; use on_ragged pad or truncate`);
    }
  } else if (maximumWidth > baseHeaders.length) {
    let nonEmptyExtra = false;
    for (let column = baseHeaders.length; column < maximumWidth; column++) {
      if (dataRecords.some(record => asText(record.values[column]).trim() !== '')) {
        nonEmptyExtra = true;
        break;
      }
    }
    if (options.onRagged === 'truncate') {
      warnings.push(both(
        `${extraRows} filas tenían campos extra; se truncaron`,
        `${extraRows} rows had extra fields; they were truncated`));
    } else if (nonEmptyExtra) {
      for (let column = baseHeaders.length; column < maximumWidth; column++) {
        baseHeaders.push(`column_${column + 1}`);
        generatedColumns.push(`column_${column + 1}`);
      }
      warnings.push(both(
        `${extraRows} filas tenían campos extra; se añadieron ${generatedColumns.length} columnas generadas`,
        `${extraRows} rows had extra fields; ${generatedColumns.length} generated columns were added`));
    } else {
      warnings.push(both(
        `${extraRows} filas tenían campos extra vacíos; se ignoraron`,
        `${extraRows} rows had empty extra fields; they were ignored`));
    }
  }

  if (missingRows > 0) {
    warnings.push(both(
      `${missingRows} filas tenían menos campos; se rellenaron con vacío`,
      `${missingRows} rows had fewer fields; they were padded with empty values`));
  }

  const rawNames = hasHeader ? rawHeaderRow.map(value => asText(value).trim()) : [];
  const duplicateNames = [];
  const duplicateCounts = new Map();
  for (const name of rawNames) duplicateCounts.set(name, (duplicateCounts.get(name) || 0) + 1);
  for (const [name, count] of duplicateCounts) {
    if (count > 1) duplicateNames.push({name, count});
  }
  if (duplicateNames.length > 0) {
    warnings.push(both(
      `Cabeceras duplicadas: ${duplicateNames.map(item => item.name).join(', ')}`,
      `Duplicate headers: ${duplicateNames.map(item => item.name).join(', ')}`));
  }

  const emptyHeaders = rawNames
    .map((name, index) => ({name, index}))
    .filter(item => !item.name)
    .map(item => item.index + 1);
  if (emptyHeaders.length > 0) {
    warnings.push(both(
      `Cabeceras vacías en las columnas ${emptyHeaders.join(', ')}; se generaron nombres`,
      `Empty headers in columns ${emptyHeaders.join(', ')}; names were generated`));
  }

  if (parsed.blankLines > 0) {
    warnings.push(both(
      `Se omitieron ${parsed.blankLines} líneas vacías`,
      `${parsed.blankLines} blank lines were skipped`));
  }

  const headers = uniqueHeaders(baseHeaders);
  const rows = dataRecords.map(record => {
    const values = [];
    for (let index = 0; index < headers.length; index++) values.push(asText(record.values[index]));
    return {values, row: record.row};
  });

  return {
    hasHeader,
    rawHeaders: hasHeader ? rawHeaderRow.map(value => asText(value)) : null,
    headers,
    rows,
    warnings,
    missingRows,
    extraRows,
    generatedColumns,
    duplicateHeaders: duplicateNames,
    emptyHeaders,
    blankLines: parsed.blankLines
  };
}

function findColumn(headers, value, label) {
  const given = asText(value);
  if (!given.trim()) fail(`Falta ${label}`, `${label} is required`);
  let index = headers.indexOf(given);
  if (index < 0) index = headers.indexOf(given.trim());
  if (index < 0) {
    const matches = [];
    headers.forEach((header, position) => {
      if (header.toLowerCase() === given.trim().toLowerCase()) matches.push(position);
    });
    if (matches.length === 1) index = matches[0];
    else if (matches.length > 1) {
      fail(`La columna ${given} es ambigua`, `Column ${given} is ambiguous`);
    }
  }
  if (index < 0) {
    fail(`No existe la columna ${given}; columnas: ${headers.join(', ')}`,
      `Column ${given} does not exist; columns: ${headers.join(', ')}`);
  }
  return index;
}

function requireColumnNames(value, label, maximum) {
  if (!Array.isArray(value) || value.length === 0) {
    fail(`${label} debe ser una lista no vacía`, `${label} must be a non-empty list`);
  }
  if (value.length > maximum) {
    fail(`${label} admite como máximo ${maximum} elementos`,
      `${label} accepts at most ${maximum} items`);
  }
  const names = value.map(item => asText(item).trim());
  if (names.some(name => !name)) fail(`${label} no puede contener nombres vacíos`,
    `${label} cannot contain empty names`);
  if (new Set(names).size !== names.length) {
    fail(`${label} no puede contener nombres repetidos`, `${label} cannot contain repeated names`);
  }
  return names;
}

function rowObject(headers, values) {
  const object = Object.create(null);
  headers.forEach((header, index) => {
    object[header] = values[index] == null ? '' : values[index];
  });
  return object;
}

function csvCell(value, delimiter) {
  const text = asText(value);
  if (text === '') return '';
  if (text.includes(delimiter) || text.includes('"') || /[\r\n]/.test(text) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function buildCsv(headers, rows, delimiter, lineEnding) {
  const lines = [];
  lines.push(headers.map(header => csvCell(header, delimiter)).join(delimiter));
  for (const row of rows) {
    const values = Array.isArray(row) ? row : row.values;
    const cells = [];
    for (let index = 0; index < headers.length; index++) {
      cells.push(csvCell(values[index] == null ? '' : values[index], delimiter));
    }
    lines.push(cells.join(delimiter));
  }
  return `${lines.join(lineEnding)}${lineEnding}`;
}

function buildJson(headers, rows) {
  const objects = rows.map(row => rowObject(headers, row.values));
  return `${JSON.stringify(objects, null, 2)}\n`;
}

function formulaRisk(value) {
  const text = asText(value);
  if (!text) return false;
  const first = text[0];
  if (first === '=' || first === '@') return true;
  if ((first === '+' || first === '-') && /[A-Za-z@]/.test(text[1] || '')) return true;
  if (first === '\t' || first === '\r') return true;
  return false;
}

function trackDropped(target, row, reason, extra) {
  if (target.length >= MAX_DROPPED_TRACK) return;
  target.push({
    row: row.row,
    reason,
    ...extra,
    values: row.values.map(value => truncateCell(value, 200))
  });
}

function operationDetail(detail) {
  const output = {};
  for (const key of Object.keys(detail)) {
    const value = detail[key];
    if (Array.isArray(value)) output[key] = value.map(item => truncateCell(item, 80));
    else if (typeof value === 'string') output[key] = truncateCell(value, 120);
    else output[key] = value;
  }
  return output;
}

function applyRules(headers, rows, rules) {
  const state = {
    headers: headers.slice(),
    rows: rows.map(row => ({values: row.values.slice(), row: row.row}))
  };
  const operations = [];
  const dropped = [];
  let droppedCount = 0;
  const warnings = [];

  rules.forEach((rawRule, position) => {
    const rule = rawRule && typeof rawRule === 'object' && !Array.isArray(rawRule) ? rawRule : null;
    if (!rule) fail(`La regla ${position + 1} no es un objeto`, `Rule ${position + 1} is not an object`);
    const type = asText(rule.type).trim().toLowerCase();
    if (!type) fail(`La regla ${position + 1} no tiene type`, `Rule ${position + 1} has no type`);

    if (type === 'rename') {
      const from = asText(rule.from).trim();
      const to = asText(rule.to).trim();
      if (!from || !to) fail(`La regla ${position + 1} rename necesita from y to`,
        `Rule ${position + 1} rename needs from and to`);
      const index = findColumn(state.headers, from, `la columna from de la regla ${position + 1}`);
      if (from !== to) {
        const existing = state.headers.indexOf(to);
        if (existing >= 0 && existing !== index) {
          fail(`La regla ${position + 1} no puede renombrar a una columna existente: ${to}`,
            `Rule ${position + 1} cannot rename to an existing column: ${to}`);
        }
        state.headers[index] = to;
      }
      operations.push({
        index: position + 1,
        type,
        affected: from !== to ? 1 : 0,
        detail: operationDetail({from, to})
      });
      return;
    }

    if (type === 'drop') {
      const names = requireColumnNames(rule.columns, `columns de la regla ${position + 1}`, MAX_RULE_COLUMNS);
      const indexes = names.map(name => findColumn(state.headers, name, `la columna de la regla ${position + 1}`));
      if (indexes.length >= state.headers.length) {
        fail(`La regla ${position + 1} no puede eliminar todas las columnas`,
          `Rule ${position + 1} cannot drop every column`);
      }
      const remove = new Set(indexes);
      state.headers = state.headers.filter((_, index) => !remove.has(index));
      state.rows = state.rows.map(row => ({
        values: row.values.filter((_, index) => !remove.has(index)),
        row: row.row
      }));
      operations.push({
        index: position + 1,
        type,
        affected: indexes.length,
        detail: operationDetail({columns: names})
      });
      return;
    }

    if (type === 'keep') {
      const names = requireColumnNames(rule.columns, `columns de la regla ${position + 1}`, MAX_RULE_COLUMNS);
      const indexes = names.map(name => findColumn(state.headers, name, `la columna de la regla ${position + 1}`));
      state.headers = indexes.map(index => state.headers[index]);
      state.rows = state.rows.map(row => ({
        values: indexes.map(index => row.values[index]),
        row: row.row
      }));
      operations.push({
        index: position + 1,
        type,
        affected: indexes.length,
        detail: operationDetail({columns: names})
      });
      return;
    }

    if (type === 'trim') {
      let indexes;
      if (rule.columns == null) indexes = state.headers.map((_, index) => index);
      else {
        const names = requireColumnNames(rule.columns, `columns de la regla ${position + 1}`, MAX_RULE_COLUMNS);
        indexes = names.map(name => findColumn(state.headers, name, `la columna de la regla ${position + 1}`));
      }
      let changed = 0;
      for (const row of state.rows) {
        for (const index of indexes) {
          const before = row.values[index] == null ? '' : row.values[index];
          const after = before.trim();
          if (after !== before) {
            row.values[index] = after;
            changed++;
          }
        }
      }
      operations.push({
        index: position + 1,
        type,
        affected: changed,
        detail: operationDetail({
          columns: rule.columns == null ? 'all' : indexes.map(index => state.headers[index])
        })
      });
      return;
    }

    if (type === 'dedupe') {
      const names = requireColumnNames(rule.keys, `keys de la regla ${position + 1}`, MAX_RULE_COLUMNS);
      const indexes = names.map(name => findColumn(state.headers, name, `la columna de la regla ${position + 1}`));
      const keep = asText(rule.keep || 'first').trim().toLowerCase();
      if (keep !== 'first' && keep !== 'last') {
        fail(`La regla ${position + 1} dedupe usa keep first o last`,
          `Rule ${position + 1} dedupe uses keep first or last`);
      }
      const trim = rule.trim !== false;
      const caseSensitive = rule.case_sensitive === true;
      const skipEmptyKeys = rule.skip_empty_keys === true;
      const keys = state.rows.map(row => {
        const parts = indexes.map(index => {
          let value = asText(row.values[index]);
          if (trim) value = value.trim();
          if (!caseSensitive) value = value.toLowerCase();
          return value;
        });
        return {key: JSON.stringify(parts), empty: parts.every(part => part === '')};
      });
      const keptIndex = new Map();
      if (keep === 'first') {
        keys.forEach((item, index) => {
          if (skipEmptyKeys && item.empty) return;
          if (!keptIndex.has(item.key)) keptIndex.set(item.key, index);
        });
      } else {
        keys.forEach((item, index) => {
          if (skipEmptyKeys && item.empty) return;
          keptIndex.set(item.key, index);
        });
      }
      const droppedBefore = droppedCount;
      const kept = state.rows.map((row, index) => {
        if (skipEmptyKeys && keys[index].empty) return true;
        const isKept = keptIndex.get(keys[index].key) === index;
        if (!isKept) {
          trackDropped(dropped, row, 'duplicate', {
            rule: position + 1,
            keys: names.map(name => truncateCell(name, 80))
          });
          droppedCount++;
        }
        return isKept;
      });
      state.rows = state.rows.filter((_, index) => kept[index]);
      operations.push({
        index: position + 1,
        type,
        affected: droppedCount - droppedBefore,
        detail: operationDetail({keys: names, keep, case_sensitive: caseSensitive, trim})
      });
      return;
    }

    if (type === 'filter') {
      const columnName = asText(rule.column).trim();
      if (!columnName) fail(`La regla ${position + 1} filter necesita column`,
        `Rule ${position + 1} filter needs column`);
      const column = findColumn(state.headers, columnName, `la columna de la regla ${position + 1}`);
      const operator = asText(rule.operator).trim().toLowerCase();
      if (!FILTER_OPERATORS.includes(operator)) {
        fail(`Operador de filtro no válido: ${operator}; usa ${FILTER_OPERATORS.join(', ')}`,
          `Invalid filter operator: ${operator}; use ${FILTER_OPERATORS.join(', ')}`);
      }
      const needsValue = !['empty', 'not_empty'].includes(operator);
      if (needsValue && !hasOwn(rule, 'value')) {
        fail(`La regla ${position + 1} filter ${operator} necesita value`,
          `Rule ${position + 1} filter ${operator} needs value`);
      }
      const caseSensitive = rule.case_sensitive === true;
      const negate = rule.negate === true;
      let regex = null;
      let list = null;
      if (operator === 'regex') {
        const pattern = asText(rule.value);
        if (pattern.length > MAX_REGEX_LENGTH) {
          fail(`La expresión regular supera ${MAX_REGEX_LENGTH} caracteres`,
            `Regular expression exceeds ${MAX_REGEX_LENGTH} characters`);
        }
        try {
          regex = new RegExp(pattern, caseSensitive ? '' : 'i');
        } catch (error) {
          fail(`Expresión regular no válida: ${error.message}`, `Invalid regular expression: ${error.message}`);
        }
      }
      if (operator === 'in' || operator === 'not_in') {
        const rawValues = Array.isArray(rule.value) ? rule.value : asText(rule.value).split('|');
        list = rawValues.map(item => {
          let value = asText(item).trim();
          if (!caseSensitive) value = value.toLowerCase();
          return value;
        });
      }
      let numericInvalid = 0;
      const matches = value => {
        const text = asText(value);
        const trimmed = text.trim();
        let result;
        if (operator === 'empty') result = trimmed === '';
        else if (operator === 'not_empty') result = trimmed !== '';
        else if (operator === 'regex') result = regex.test(text);
        else if (operator === 'equals' || operator === 'not_equals' ||
                 operator === 'contains' || operator === 'not_contains' ||
                 operator === 'starts_with' || operator === 'ends_with' ||
                 operator === 'in' || operator === 'not_in') {
          let left = text;
          let right = asText(rule.value);
          if (!caseSensitive) {
            left = left.toLowerCase();
            right = right.toLowerCase();
          }
          if (operator === 'equals' || operator === 'not_equals') result = left === right;
          else if (operator === 'contains' || operator === 'not_contains') result = left.includes(right);
          else if (operator === 'starts_with') result = left.startsWith(right);
          else if (operator === 'ends_with') result = left.endsWith(right);
          else {
            const candidate = caseSensitive ? trimmed : trimmed.toLowerCase();
            result = list.includes(candidate);
            if (operator === 'not_in') result = !result;
          }
          if (operator === 'not_equals') result = !result;
          if (operator === 'not_contains') result = !result;
        } else {
          const left = trimmed === '' ? NaN : Number(trimmed);
          const right = Number(asText(rule.value).trim());
          if (!Number.isFinite(left) || !Number.isFinite(right)) {
            numericInvalid++;
            result = false;
          } else if (operator === 'gt') result = left > right;
          else if (operator === 'gte') result = left >= right;
          else if (operator === 'lt') result = left < right;
          else result = left <= right;
        }
        return negate ? !result : result;
      };
      const kept = state.rows.map(row => matches(row.values[column]));
      const removed = kept.filter(value => !value).length;
      state.rows = state.rows.filter((row, index) => {
        if (kept[index]) return true;
        trackDropped(dropped, row, 'filter', {
          rule: position + 1,
          column: state.headers[column],
          operator
        });
        return false;
      });
      droppedCount += removed;
      if (numericInvalid > 0) {
        warnings.push(both(
          `La regla ${position + 1} comparó ${numericInvalid} valores no numéricos como falsos`,
          `Rule ${position + 1} treated ${numericInvalid} non-numeric values as false`));
      }
      operations.push({
        index: position + 1,
        type,
        affected: removed,
        detail: operationDetail({
          column: state.headers[column],
          operator,
          value: needsValue ? rule.value : null,
          negate,
          case_sensitive: caseSensitive
        })
      });
      return;
    }

    if (type === 'split') {
      const columnName = asText(rule.column).trim();
      if (!columnName) fail(`La regla ${position + 1} split necesita column`,
        `Rule ${position + 1} split needs column`);
      const column = findColumn(state.headers, columnName, `la columna de la regla ${position + 1}`);
      const sourceName = state.headers[column];
      const separator = asText(rule.separator);
      if (separator === '') fail(`La regla ${position + 1} split necesita separator no vacío`,
        `Rule ${position + 1} split needs a non-empty separator`);
      const into = requireColumnNames(rule.into, `into de la regla ${position + 1}`, MAX_SPLIT_INTO);
      const dropOriginal = rule.drop_original !== false;
      const trim = rule.trim !== false;
      const overflow = asText(rule.overflow || 'last').trim().toLowerCase();
      if (!['error', 'drop', 'last'].includes(overflow)) {
        fail(`La regla ${position + 1} split usa overflow error, drop o last`,
          `Rule ${position + 1} split uses overflow error, drop or last`);
      }
      const remaining = state.headers.filter((_, index) => !(dropOriginal && index === column));
      for (const name of into) {
        if (remaining.includes(name)) {
          fail(`La regla ${position + 1} split crea una columna existente: ${name}`,
            `Rule ${position + 1} split creates an existing column: ${name}`);
        }
      }
      const nextHeaders = state.headers.slice();
      if (dropOriginal) nextHeaders.splice(column, 1, ...into);
      else nextHeaders.splice(column + 1, 0, ...into);
      if (nextHeaders.length > MAX_COLUMNS) {
        fail(`La regla ${position + 1} supera ${MAX_COLUMNS} columnas`,
          `Rule ${position + 1} exceeds ${MAX_COLUMNS} columns`);
      }
      let changed = 0;
      for (const row of state.rows) {
        const original = row.values.slice();
        let parts = asText(row.values[column]).split(separator);
        if (trim) parts = parts.map(part => part.trim());
        if (parts.length > into.length) {
          if (overflow === 'error') {
            fail(`La fila ${row.row} produce ${parts.length} partes y split espera ${into.length}`,
              `Row ${row.row} produces ${parts.length} parts and split expects ${into.length}`);
          }
          if (overflow === 'drop') parts = parts.slice(0, into.length);
          else {
            const folded = parts.slice(0, into.length - 1);
            folded.push(parts.slice(into.length - 1).join(separator));
            parts = folded;
          }
        }
        while (parts.length < into.length) parts.push('');
        if (dropOriginal) row.values.splice(column, 1, ...parts);
        else row.values.splice(column + 1, 0, ...parts);
        if (JSON.stringify(original) !== JSON.stringify(row.values)) changed++;
      }
      state.headers = nextHeaders;
      operations.push({
        index: position + 1,
        type,
        affected: changed,
        detail: operationDetail({
          column: sourceName,
          into,
          separator,
          drop_original: dropOriginal,
          overflow
        })
      });
      return;
    }

    if (type === 'combine') {
      const names = requireColumnNames(rule.columns, `columns de la regla ${position + 1}`, MAX_RULE_COLUMNS);
      const indexes = names.map(name => findColumn(state.headers, name, `la columna de la regla ${position + 1}`));
      const into = asText(rule.into).trim();
      if (!into) fail(`La regla ${position + 1} combine necesita into`,
        `Rule ${position + 1} combine needs into`);
      if (indexes.some(index => state.headers[index] === into)) {
        fail(`La regla ${position + 1} combine no puede usar una columna de origen como into`,
          `Rule ${position + 1} combine cannot use a source column as into`);
      }
      if (state.headers.includes(into)) {
        fail(`La regla ${position + 1} combine crea una columna existente: ${into}`,
          `Rule ${position + 1} combine creates an existing column: ${into}`);
      }
      const separator = asText(rule.separator);
      const dropSources = rule.drop_sources !== false;
      const skipEmpty = rule.skip_empty === true;
      const first = Math.min(...indexes);
      const last = Math.max(...indexes);
      const sourceSet = new Set(indexes);
      let nextHeaders;
      if (dropSources) {
        nextHeaders = state.headers.filter((_, index) => !sourceSet.has(index));
        nextHeaders.splice(first, 0, into);
      } else {
        nextHeaders = state.headers.slice();
        nextHeaders.splice(last + 1, 0, into);
      }
      if (nextHeaders.length > MAX_COLUMNS) {
        fail(`La regla ${position + 1} supera ${MAX_COLUMNS} columnas`,
          `Rule ${position + 1} exceeds ${MAX_COLUMNS} columns`);
      }
      let changed = 0;
      for (const row of state.rows) {
        const original = row.values.slice();
        const pieces = indexes.map(index => asText(row.values[index]));
        const joined = pieces.filter(piece => !skipEmpty || piece.trim() !== '').join(separator);
        const nextValues = [];
        if (dropSources) {
          for (let index = 0; index < row.values.length; index++) {
            if (!sourceSet.has(index)) nextValues.push(row.values[index]);
            else if (index === first) nextValues.push(joined);
          }
        } else {
          for (let index = 0; index < row.values.length; index++) {
            nextValues.push(row.values[index]);
            if (index === last) nextValues.push(joined);
          }
        }
        row.values = nextValues;
        if (JSON.stringify(original) !== JSON.stringify(row.values)) changed++;
      }
      state.headers = nextHeaders;
      operations.push({
        index: position + 1,
        type,
        affected: changed,
        detail: operationDetail({
          columns: names,
          into,
          separator,
          drop_sources: dropSources,
          skip_empty: skipEmpty
        })
      });
      return;
    }

    if (type === 'drop_empty') {
      const before = state.rows.length;
      state.rows = state.rows.filter(row => {
        const empty = row.values.every(value => asText(value).trim() === '');
        if (empty) trackDropped(dropped, row, 'empty', {rule: position + 1});
        return !empty;
      });
      const removed = before - state.rows.length;
      droppedCount += removed;
      operations.push({
        index: position + 1,
        type,
        affected: removed,
        detail: {}
      });
      return;
    }

    fail(`Tipo de regla no soportado: ${type}`, `Unsupported rule type: ${type}`);
  });

  return {headers: state.headers, rows: state.rows, operations, dropped, droppedCount, warnings};
}

async function readCsvFile(path, requestedEncoding) {
  let stat;
  try {
    stat = await chrome.antigem.stat({path});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  if (!stat || !stat.isFile) fail('La ruta debe ser un archivo', 'Path must be a file');
  if (!stat.size) fail('El archivo está vacío', 'File is empty');
  if (stat.size > MAX_INPUT_BYTES) {
    fail(`El archivo supera el límite de ${MAX_INPUT_BYTES} bytes`,
      `File exceeds the ${MAX_INPUT_BYTES} byte limit`);
  }
  let base64;
  try {
    base64 = await chrome.antigem.readFile({path, encoding: 'base64'});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  const bytes = base64ToBytes(base64);
  if (bytes.length !== stat.size) {
    fail('El tamaño leído no coincide con el archivo', 'Read size does not match the file');
  }
  const decoded = decodeBytes(bytes, requestedEncoding);
  return {stat, bytes, ...decoded};
}

async function loadTable(path, args) {
  const raw = await readCsvFile(path, args.encoding);
  const explicitDelimiter = normalizeDelimiter(args.delimiter);
  let text = raw.text;
  let sepDirective = null;
  let delimiterSource = 'explicit';
  let delimiter = explicitDelimiter;

  if (explicitDelimiter === 'auto') {
    const stripped = stripSepDirective(text);
    if (stripped.directive) {
      sepDirective = stripped.delimiter;
      text = stripped.text;
      delimiter = sepDirective;
      delimiterSource = 'sep-directive';
    } else {
      const sniffed = sniffDelimiter(text);
      delimiter = sniffed.found ? sniffed.delimiter : (path.toLowerCase().endsWith('.tsv') ? '\t' : ',');
      delimiterSource = sniffed.found ? 'sniffed' : 'default';
    }
  }

  const newline = detectNewline(text);
  const parsed = parseCsv(text, delimiter);
  const prepared = prepareTable(parsed, {
    hasHeader: args.has_header !== false,
    headerMode: normalizeHeaderMode(args.header_mode),
    headerPrefix: asText(args.header_prefix),
    onRagged: normalizeRaggedMode(args.on_ragged)
  });

  return {
    path,
    text,
    originalText: raw.text,
    delimiter,
    delimiterSource,
    sepDirective,
    newline,
    encoding: {
      requested: raw.requested,
      used: raw.used,
      bom: raw.bom,
      fallback: raw.fallback
    },
    stat: raw.stat,
    parsed,
    prepared
  };
}

function sampleRows(headers, rows, limit) {
  return rows.slice(0, limit).map(row => ({
    row: row.row,
    values: row.values.slice(0, headers.length).map(value => truncateCell(value, 200))
  }));
}

function inspectColumns(headers, rows, maximum) {
  const columns = [];
  const count = Math.min(headers.length, maximum);
  for (let index = 0; index < count; index++) {
    const distinct = new Set();
    const examples = [];
    const typed = [];
    let nonEmpty = 0;
    let capped = false;
    for (const row of rows) {
      const value = asText(row.values[index]);
      if (value.trim() === '') continue;
      nonEmpty++;
      if (typed.length < 1000) typed.push(value);
      if (!distinct.has(value)) {
        if (distinct.size < MAX_PROFILE_DISTINCT) {
          distinct.add(value);
          if (examples.length < 3) examples.push(truncateCell(value, 80));
        } else {
          capped = true;
        }
      }
    }
    columns.push({
      name: headers[index],
      index,
      nonEmpty,
      empty: rows.length - nonEmpty,
      distinct: distinct.size,
      distinctCapped: capped,
      type: inferColumnType(typed),
      examples
    });
  }
  return {columns, truncated: headers.length > count};
}

function inferColumnType(values) {
  if (values.length === 0) return 'empty';
  let integer = true;
  let number = true;
  let date = true;
  let boolean = true;
  for (const raw of values) {
    const value = asText(raw).trim();
    if (!value) continue;
    if (!/^[+-]?\d+$/.test(value)) integer = false;
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) number = false;
    if (!/^\d{4}-\d{2}-\d{2}(?:[T ][0-9:.+-]+)?$/.test(value)) date = false;
    if (!['true', 'false', 'yes', 'no', 'si', 'sí'].includes(value.toLowerCase())) boolean = false;
  }
  if (integer) return 'integer';
  if (number) return 'number';
  if (date) return 'date';
  if (boolean) return 'boolean';
  return 'text';
}

function countFormulaRisk(headers, rows) {
  let cells = 0;
  let affectedRows = 0;
  for (const row of rows) {
    let hit = false;
    for (let index = 0; index < headers.length; index++) {
      if (formulaRisk(row.values[index])) {
        cells++;
        hit = true;
      }
    }
    if (hit) affectedRows++;
  }
  return {cells, rows: affectedRows};
}

function countExactDuplicates(rows) {
  const seen = new Set();
  let duplicates = 0;
  for (const row of rows) {
    const key = JSON.stringify(row.values);
    if (seen.has(key)) duplicates++;
    else seen.add(key);
  }
  return duplicates;
}

function inspectKeys(table, keys) {
  if (keys == null) return null;
  if (!Array.isArray(keys)) fail('keys debe ser una lista', 'keys must be a list');
  if (keys.length > MAX_KEYS) fail(`keys admite como máximo ${MAX_KEYS} columnas`,
    `keys accepts at most ${MAX_KEYS} columns`);
  const reports = [];
  for (const key of keys) {
    const index = findColumn(table.prepared.headers, key, 'la columna de keys');
    const groups = new Map();
    table.prepared.rows.forEach(row => {
      const value = asText(row.values[index]);
      if (!groups.has(value)) groups.set(value, {count: 0, rows: []});
      const group = groups.get(value);
      group.count++;
      if (group.rows.length < 3) group.rows.push(row.row);
    });
    let groupCount = 0;
    let duplicateRows = 0;
    const sample = [];
    for (const [value, group] of groups) {
      if (group.count < 2) continue;
      groupCount++;
      duplicateRows += group.count - 1;
      if (sample.length < MAX_DIFF_SAMPLE) {
        sample.push({value: truncateCell(value, 80), count: group.count, rows: group.rows});
      }
    }
    reports.push({
      column: table.prepared.headers[index],
      groups: groupCount,
      duplicateRows,
      sample
    });
  }
  return reports;
}

function inspectSample(table, limit) {
  let truncated = false;
  const sample = [];
  for (const row of table.prepared.rows.slice(0, limit)) {
    const values = Object.create(null);
    table.prepared.headers.forEach((header, index) => {
      const value = asText(row.values[index]);
      if (value.length > MAX_CELL_PREVIEW) truncated = true;
      values[header] = truncateCell(value, MAX_CELL_PREVIEW);
    });
    sample.push({row: row.row, values});
  }
  return {sample, truncated};
}

function buildWarnings(table) {
  const warnings = table.prepared.warnings.slice();
  if (table.sepDirective) {
    warnings.push(both(
      `Se aplicó la directiva sep=${table.sepDirective}; la primera línea no es un dato`,
      `The sep=${table.sepDirective} directive was applied; the first line is not data`));
  }
  if (table.encoding.fallback) {
    warnings.push(both(
      'El texto no era UTF-8 válido; se decodificó como Windows-1252/ISO-8859-1',
      'The text was not valid UTF-8; it was decoded as Windows-1252/ISO-8859-1'));
  }
  return warnings;
}

async function csvInspect(args) {
  const path = normalizePath(args.path, 'la ruta del CSV', 'CSV path');
  const table = await loadTable(path, args);
  const sampleLimit = clampInt(args.sample_rows, 0, MAX_SAMPLE_ROWS, 5);
  const profileLimit = clampInt(args.max_columns, 1, MAX_PROFILE_COLUMNS, 50);
  const sample = inspectSample(table, sampleLimit);
  const profiles = inspectColumns(table.prepared.headers, table.prepared.rows, profileLimit);
  const formula = countFormulaRisk(table.prepared.headers, table.prepared.rows);
  const duplicateRows = countExactDuplicates(table.prepared.rows);
  const keys = inspectKeys(table, args.keys);
  const warnings = buildWarnings(table);

  if (formula.cells > 0) {
    warnings.push(both(
      `${formula.cells} celdas empiezan con =, +, @ o un signo seguido de letra; una hoja de cálculo podría interpretarlas como fórmulas`,
      `${formula.cells} cells start with =, +, @ or a sign followed by a letter; a spreadsheet may treat them as formulas`));
  }
  if (duplicateRows > 0) {
    warnings.push(both(
      `${duplicateRows} filas son duplicados exactos de otra fila`,
      `${duplicateRows} rows are exact duplicates of another row`));
  }
  if (keys) {
    for (const report of keys) {
      if (report.duplicateRows > 0) {
        warnings.push(both(
          `La columna ${report.column} tiene ${report.duplicateRows} valores duplicados en ${report.groups} grupos`,
          `Column ${report.column} has ${report.duplicateRows} duplicate values in ${report.groups} groups`));
      }
    }
  }
  if (table.prepared.rows.length === 0) {
    warnings.push(both('El CSV solo tiene cabecera, sin filas de datos',
      'The CSV only has a header, with no data rows'));
  }

  return {
    ok: true,
    tool: 'csv_inspect',
    path,
    file: {
      bytes: table.stat.size,
      encoding: table.encoding,
      delimiter: {
        character: table.delimiter,
        label: delimiterLabel(table.delimiter),
        source: table.delimiterSource
      },
      newline: table.newline,
      sepDirective: table.sepDirective
    },
    headers: {
      present: table.prepared.hasHeader,
      raw: table.prepared.rawHeaders,
      effective: table.prepared.headers,
      duplicates: table.prepared.duplicateHeaders,
      empty: table.prepared.emptyHeaders
    },
    rows: {
      data: table.prepared.rows.length,
      total: table.prepared.rows.length + (table.prepared.hasHeader ? 1 : 0),
      columns: table.prepared.headers.length,
      blankLines: table.prepared.blankLines
    },
    ragged: {
      missingRows: table.prepared.missingRows,
      extraRows: table.prepared.extraRows,
      generatedColumns: table.prepared.generatedColumns
    },
    sample: sample.sample,
    sampleTruncated: sample.truncated,
    columns: profiles.columns,
    columnsTruncated: profiles.truncated,
    duplicateRows,
    formulaRisk: formula,
    keys,
    warnings,
    message: both(
      `CSV inspeccionado: ${table.prepared.rows.length} filas de datos, ${table.prepared.headers.length} columnas, delimitador ${delimiterLabel(table.delimiter)}`,
      `CSV inspected: ${table.prepared.rows.length} data rows, ${table.prepared.headers.length} columns, ${delimiterLabel(table.delimiter)} delimiter`)
  };
}

function outputFormatFor(path) {
  const lower = path.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.tsv')) return 'tsv';
  return 'csv';
}

function outputLineEnding(value, detected) {
  const mode = asText(value).trim().toLowerCase() || 'auto';
  if (mode === 'lf') return '\n';
  if (mode === 'crlf') return '\r\n';
  if (mode === 'cr') return '\r';
  if (mode !== 'auto') fail('line_ending usa auto, lf, crlf o cr', 'line_ending uses auto, lf, crlf or cr');
  if (detected.style === 'crlf') return '\r\n';
  if (detected.style === 'cr') return '\r';
  return '\n';
}

async function writeText(path, text) {
  if (utf8Bytes(text).length > MAX_OUTPUT_BYTES) {
    fail(`La salida supera el límite de ${MAX_OUTPUT_BYTES} bytes`,
      `Output exceeds the ${MAX_OUTPUT_BYTES} byte limit`);
  }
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

function listDiff(before, after) {
  const added = after.filter(item => !before.includes(item));
  const removed = before.filter(item => !after.includes(item));
  return {added, removed};
}

async function csvTransform(args) {
  const path = normalizePath(args.path, 'la ruta del CSV', 'CSV path');
  const output = args.output == null || asText(args.output).trim() === '' ? null :
    normalizeOutputPath(args.output, 'la ruta de salida', 'output path', true);
  const jsonOutput = args.json_output == null || asText(args.json_output).trim() === '' ? null :
    normalizeOutputPath(args.json_output, 'la ruta JSON', 'JSON path', false);
  if (output && jsonOutput && output === jsonOutput) {
    fail('output y json_output no pueden ser la misma ruta',
      'output and json_output cannot be the same path');
  }
  if (jsonOutput && path.toLowerCase().endsWith('.json')) {
    fail('La entrada debe ser .csv o .tsv', 'Input must be .csv or .tsv');
  }

  const rules = args.rules == null ? [] : args.rules;
  if (!Array.isArray(rules)) fail('rules debe ser una lista', 'rules must be a list');
  if (rules.length > MAX_RULES) fail(`Máximo ${MAX_RULES} reglas por llamada`,
    `Maximum ${MAX_RULES} rules per call`);

  const table = await loadTable(path, args);
  const applied = applyRules(table.prepared.headers, table.prepared.rows, rules);
  const headers = applied.headers;
  const rows = applied.rows;

  const target = output || path;
  const format = outputFormatFor(target);
  const outputDelimiter = normalizeDelimiter(args.output_delimiter) === 'auto' ?
    (format === 'tsv' ? '\t' : table.delimiter) : normalizeDelimiter(args.output_delimiter);
  const lineEnding = outputLineEnding(args.line_ending, table.newline);
  const bom = args.bom === true;
  const dryRun = args.dry_run !== false;
  const backup = args.backup !== false;

  const csvContent = format === 'json' ? null : buildCsv(headers, rows, outputDelimiter, lineEnding);
  const jsonContent = format === 'json' || jsonOutput ? buildJson(headers, rows) : null;
  const outputContent = format === 'json' ? jsonContent : `${bom ? '\uFEFF' : ''}${csvContent}`;

  const headerDiff = listDiff(table.prepared.headers, headers);
  const formula = countFormulaRisk(headers, rows);
  const warnings = buildWarnings(table).concat(applied.warnings);
  if (formula.cells > 0 && format !== 'json') {
    warnings.push(both(
      `${formula.cells} celdas de la salida empiezan con =, +, @ o un signo seguido de letra; una hoja de cálculo podría interpretarlas como fórmulas`,
      `${formula.cells} output cells start with =, +, @ or a sign followed by a letter; a spreadsheet may treat them as formulas`));
  }
  if (rows.length === 0) {
    warnings.push(both('La transformación deja el CSV sin filas de datos',
      'The transformation leaves the CSV with no data rows'));
  }

  const operationsChanged = applied.operations.some(operation => operation.affected > 0);
  const headersChanged = headerDiff.added.length > 0 || headerDiff.removed.length > 0 ||
    table.prepared.headers.some((header, index) => header !== headers[index]);
  const changed = operationsChanged || headersChanged || applied.droppedCount > 0 ||
    format === 'json' || Boolean(jsonOutput);
  const beforeHeaders = table.prepared.rawHeaders || table.prepared.headers;
  const sampleBefore = sampleRows(beforeHeaders, table.prepared.rows, MAX_DIFF_SAMPLE);
  const sampleAfter = sampleRows(headers, rows, MAX_DIFF_SAMPLE);

  let previewCsv = null;
  if (csvContent != null) {
    const body = csvContent.endsWith(lineEnding) ?
      csvContent.slice(0, csvContent.length - lineEnding.length) : csvContent;
    previewCsv = truncateText(body.split(lineEnding).slice(0, 6).join(lineEnding) + lineEnding,
      MAX_RETURN_BYTES);
  }
  const previewJson = jsonContent == null ? null : truncateText(
    JSON.stringify(rows.slice(0, 3).map(row => rowObject(headers, row.values)), null, 2),
    MAX_RETURN_BYTES);

  const written = {output: false, json: false};
  const backups = {output: null, json: null};
  if (!dryRun) {
    const sameAsInput = target === path && format !== 'json' && outputContent === table.originalText;
    if (!sameAsInput) {
      backups.output = await backupIfExists(target, backup);
      await writeText(target, outputContent);
      written.output = true;
    }
    if (jsonOutput) {
      backups.json = await backupIfExists(jsonOutput, backup);
      await writeText(jsonOutput, jsonContent);
      written.json = true;
    }
  }

  const wroteAnything = written.output || written.json;
  let message;
  if (dryRun) {
    message = both(
      `Vista previa: ${table.prepared.rows.length} filas y ${table.prepared.headers.length} columnas -> ${rows.length} filas y ${headers.length} columnas; no se escribió nada`,
      `Preview: ${table.prepared.rows.length} rows and ${table.prepared.headers.length} columns -> ${rows.length} rows and ${headers.length} columns; nothing was written`);
  } else if (wroteAnything) {
    const parts = [];
    if (written.output) parts.push(`${target} (${format})`);
    if (written.json) parts.push(`${jsonOutput} (json)`);
    message = both(`Escrito ${parts.join(' y ')}`, `Wrote ${parts.join(' and ')}`);
  } else {
    message = both('Sin cambios: no hizo falta escribir', 'No changes: no write needed');
  }
  if (applied.droppedCount > 0) {
    message += both(`; ${applied.droppedCount} filas descartadas`,
      `; ${applied.droppedCount} rows dropped`);
  }

  const previewTruncated = Boolean(previewCsv && previewCsv.truncated) ||
    Boolean(previewJson && previewJson.truncated);

  return {
    ok: true,
    tool: 'csv_transform',
    path,
    output: output || null,
    json_output: jsonOutput,
    target,
    format,
    dry_run: dryRun,
    file: {
      bytes: table.stat.size,
      encoding: table.encoding,
      delimiter: {
        input: {
          character: table.delimiter,
          label: delimiterLabel(table.delimiter),
          source: table.delimiterSource
        },
        output: {
          character: outputDelimiter,
          label: delimiterLabel(outputDelimiter)
        }
      },
      newline: {
        input: table.newline,
        output: lineEnding
      },
      bom
    },
    headers: {
      raw: table.prepared.rawHeaders,
      normalized: table.prepared.headers,
      after: headers,
      added: headerDiff.added,
      removed: headerDiff.removed
    },
    diff: {
      changed,
      rowsBefore: table.prepared.rows.length,
      rowsAfter: rows.length,
      rowsDropped: applied.droppedCount,
      columnsBefore: table.prepared.headers.length,
      columnsAfter: headers.length,
      operations: applied.operations,
      droppedSample: applied.dropped.slice(0, MAX_DIFF_SAMPLE),
      droppedTruncated: applied.droppedCount > applied.dropped.length,
      sampleBefore: {headers: beforeHeaders, rows: sampleBefore},
      sampleAfter: {headers, rows: sampleAfter}
    },
    formulaRisk: formula,
    preview: {
      csv: previewCsv ? previewCsv.text : null,
      json: previewJson ? previewJson.text : null,
      truncated: previewTruncated
    },
    warnings,
    written,
    backups,
    message
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const args = message.args || {};
    if (message.tool === 'csv_inspect') return await csvInspect(args);
    if (message.tool === 'csv_transform') return await csvTransform(args);
    throw new Error(`Unknown tool: ${message.tool}`);
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{type: 'text', text: error && error.message ? error.message : String(error)}]
  }));
  return true;
});
