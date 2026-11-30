'use strict';

// test-fixture-forge — fixtures deterministas con semilla, sin red ni librerías.
// Solo usa chrome.antigem (permiso antigemFiles) y JavaScript puro.

const DEFAULT_SEED = 'test-fixture-forge';
const RECIPE_VERSION = 1;
const FORMATS = ['json', 'csv', 'sql'];
const TYPES = ['int', 'float', 'string', 'bool', 'date', 'enum', 'email', 'uuid', 'null'];
const MAX_ROWS = 1000;
const MAX_FIELDS = 30;
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
const MAX_RETURN_BYTES = 64 * 1024;
const MAX_PREVIEW = 20;
const MAX_LENGTH = 256;
const CHARSET = 'abcdefghijklmnopqrstuvwxyz0123456789';

const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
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

function nowIso() {
  return new Date().toISOString();
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.round(Math.min(max, Math.max(min, number)));
}

function utf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
  const escaped = unescape(encodeURIComponent(asText(text)));
  const out = new Uint8Array(escaped.length);
  for (let index = 0; index < escaped.length; index++) out[index] = escaped.charCodeAt(index) & 0xff;
  return out;
}

function rotr(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

// SHA-256 puro para la huella determinista del fixture.
function sha256(text) {
  const bytes = utf8Bytes(asText(text));
  const bitLength = bytes.length * 8;
  const total = Math.ceil((bytes.length + 9) / 64) * 64;
  const buffer = new Uint8Array(total);
  buffer.set(bytes);
  buffer[bytes.length] = 0x80;
  const view = new DataView(buffer.buffer);
  view.setUint32(total - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(total - 4, bitLength >>> 0, false);
  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const words = new Uint32Array(64);
  for (let offset = 0; offset < total; offset += 64) {
    for (let index = 0; index < 16; index++) words[index] = view.getUint32(offset + index * 4, false);
    for (let index = 16; index < 64; index++) {
      const small0 = rotr(words[index - 15], 7) ^ rotr(words[index - 15], 18) ^ (words[index - 15] >>> 3);
      const small1 = rotr(words[index - 2], 17) ^ rotr(words[index - 2], 19) ^ (words[index - 2] >>> 10);
      words[index] = (words[index - 16] + small0 + words[index - 7] + small1) >>> 0;
    }
    let a = hash[0];
    let b = hash[1];
    let c = hash[2];
    let d = hash[3];
    let e = hash[4];
    let f = hash[5];
    let g = hash[6];
    let h = hash[7];
    for (let index = 0; index < 64; index++) {
      const big1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + big1 + choose + SHA_K[index] + words[index]) >>> 0;
      const big0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (big0 + majority) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }
  return hash.map(value => value.toString(16).padStart(8, '0')).join('');
}

// mulberry32 con semilla FNV-1a: mismo texto -> misma secuencia.
function makeRng(seed) {
  let state = 0x811c9dc5;
  const value = asText(seed);
  for (let index = 0; index < value.length; index++) {
    state ^= value.charCodeAt(index);
    state = Math.imul(state, 0x01000193);
  }
  state = state >>> 0 || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizePath(value, labelEs, labelEn, extensions) {
  const raw = asText(value).trim();
  if (!raw) fail(`Falta ${labelEs}`, `${labelEn} is required`);
  if (raw.includes('..')) fail(`${labelEs} no puede contener ..`, `${labelEn} cannot contain ..`);
  if (!/^(~\/|\/sdcard\/|\/data\/)/.test(raw)) {
    fail(`${labelEs} debe empezar por ~/, /sdcard/ o /data/`,
      `${labelEn} must start with ~/, /sdcard/ or /data/`);
  }
  const allowed = Array.isArray(extensions) ? extensions : extensions ? [extensions] : null;
  if (allowed && !allowed.some(extension => raw.toLowerCase().endsWith(extension))) {
    fail(`${labelEs} debe terminar en ${allowed.join(', ')}`,
      `${labelEn} must end in ${allowed.join(', ')}`);
  }
  return raw;
}

function normalizeField(raw, index) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const name = asText(source.name == null ? source.field : source.name).trim();
  if (!name) fail(`Falta el nombre del campo ${index + 1}`, `Field ${index + 1} needs a name`);
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    fail(`Nombre de campo inválido: ${name}`, `Invalid field name: ${name}`);
  }
  const type = asText(source.type).trim().toLowerCase();
  if (!TYPES.includes(type)) {
    fail(`Tipo no soportado en ${name}: ${type}`, `Unsupported type in ${name}: ${type}`);
  }
  const field = {
    name,
    type,
    nullable: source.nullable === true,
    unique: source.unique === true,
    minLength: 12,
    maxLength: 12,
    prefix: '',
    precision: 2,
    domains: ['example.test'],
    values: []
  };
  if (type === 'int' || type === 'float') {
    const defaults = type === 'int' ? [0, 1000] : [0, 1];
    const min = Number(source.min);
    const max = Number(source.max);
    field.min = Number.isFinite(min) ? min : defaults[0];
    field.max = Number.isFinite(max) ? max : defaults[1];
    if (field.min > field.max) fail(`min > max en ${name}`, `min > max in ${name}`);
    if (type === 'float') field.precision = clampInt(source.precision, 0, 6, 2);
  } else if (type === 'date') {
    field.min = asText(source.min).trim() || '2020-01-01';
    field.max = asText(source.max).trim() || '2026-12-31';
    const valid = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`));
    if (!valid(field.min) || !valid(field.max) || field.min > field.max) {
      fail(`Rango de fechas inválido en ${name}`, `Invalid date range in ${name}`);
    }
  } else if (type === 'enum') {
    field.values = Array.isArray(source.values) ? source.values.map(value => asText(value)) : [];
    if (!field.values.length) fail(`enum ${name} necesita values`, `enum ${name} needs values`);
  } else if (type === 'string' || type === 'email') {
    const length = clampInt(source.length, 1, MAX_LENGTH, 12);
    field.minLength = clampInt(source.minLength, 1, MAX_LENGTH, length);
    field.maxLength = clampInt(source.maxLength, 1, MAX_LENGTH, length);
    if (field.minLength > field.maxLength) fail(`minLength > maxLength en ${name}`, `minLength > maxLength in ${name}`);
    field.prefix = asText(source.prefix);
    if (type === 'email' && Array.isArray(source.domains) && source.domains.length) {
      field.domains = source.domains.map(value => asText(value).trim()).filter(Boolean);
    }
    if (!field.domains.length) fail(`email ${name} necesita domains`, `email ${name} needs domains`);
  }
  return field;
}

function normalizeRelations(raw, fields) {
  const list = Array.isArray(raw) ? raw : [];
  const names = fields.map(field => field.name);
  return list.filter(item => item && typeof item === 'object' && !Array.isArray(item)).map(item => {
    const field = asText(item.field).trim();
    if (!names.includes(field)) {
      fail(`RELATION_SOURCE_INVALID: destino ${field} no existe`, `RELATION_SOURCE_INVALID: target ${field} does not exist`);
    }
    const from = asText(item.from).trim();
    const pool = Array.isArray(item.pool) ? item.pool.map(value => asText(value)) : [];
    if (!from && !pool.length) {
      fail(`RELATION_SOURCE_INVALID: ${field} necesita from o pool`, `RELATION_SOURCE_INVALID: ${field} needs from or pool`);
    }
    if (from) {
      if (!names.includes(from) || names.indexOf(from) >= names.indexOf(field)) {
        fail(`RELATION_SOURCE_INVALID: ${from} debe declararse antes de ${field}`,
          `RELATION_SOURCE_INVALID: ${from} must be declared before ${field}`);
      }
    }
    return {field, from: from || null, pool: pool.length ? pool : null};
  });
}

function randomChars(rng, length) {
  let text = '';
  for (let index = 0; index < length; index++) {
    text += CHARSET[Math.floor(rng() * CHARSET.length)];
  }
  return text;
}

function randomValue(field, rng) {
  if (field.type === 'null') return null;
  if (field.type === 'bool') return rng() < 0.5;
  if (field.type === 'enum') return field.values[Math.floor(rng() * field.values.length)];
  if (field.type === 'int') return Math.floor(field.min + rng() * (field.max - field.min + 1));
  if (field.type === 'float') {
    const value = field.min + rng() * (field.max - field.min);
    return Number(value.toFixed(field.precision));
  }
  if (field.type === 'date') {
    const start = Date.parse(`${field.min}T00:00:00Z`);
    const end = Date.parse(`${field.max}T00:00:00Z`);
    const stamp = start + Math.floor(rng() * (end - start + 86400000));
    return new Date(stamp).toISOString().slice(0, 10);
  }
  const length = field.minLength + Math.floor(rng() * (field.maxLength - field.minLength + 1));
  if (field.type === 'email') {
    const domain = field.domains[Math.floor(rng() * field.domains.length)];
    return `${field.prefix}${randomChars(rng, Math.max(1, length))}@${domain}`;
  }
  if (field.type === 'uuid') {
    let digits = '';
    for (let index = 0; index < 32; index++) digits += Math.floor(rng() * 16).toString(16);
    return `${digits.slice(0, 8)}-${digits.slice(8, 12)}-4${digits.slice(13, 16)}-${
      (8 + (parseInt(digits[16], 16) % 4)).toString(16)}${digits.slice(17, 20)}-${digits.slice(20)}`;
  }
  return `${field.prefix}${randomChars(rng, length)}`;
}

function keyOf(value) {
  return value === null ? 'null' : `${typeof value}:${String(value)}`;
}

function edgePlan(field, count) {
  const plan = [];
  const add = (value, reason) => {
    if (!plan.some(item => keyOf(item.value) === keyOf(value))) plan.push({value, reason});
  };
  if (field.type === 'int' || field.type === 'float' || field.type === 'date') {
    add(field.min, 'min');
    add(field.max, 'max');
  } else if (field.type === 'enum') {
    add(field.values[0], 'first enum value');
  } else if (field.type === 'string') {
    add(`${field.prefix}edge`, 'first string value');
  } else if (field.type === 'email') {
    add(`${field.prefix}edge@${field.domains[0]}`, 'first email value');
  } else if (field.type === 'bool') {
    add(true, 'true');
  }
  if (field.type === 'null' || field.nullable) add(null, 'null');
  return plan.slice(0, Math.min(3, count));
}

function generateData(options) {
  const {seed, fields, relations, count, table, format, edgeCases, nullRate} = options;
  const rng = makeRng(seed);
  const columns = {};
  const edgeCasesFound = [];
  const warnings = [];
  const seen = new Map(fields.map(field => [field.name, new Set()]));

  for (const field of fields) {
    const values = new Array(count);
    const relation = relations.find(item => item.field === field.name) || null;
    const plan = edgeCases && !relation ? edgePlan(field, count) : [];
    for (let index = 0; index < count; index++) {
      let value;
      if (relation) {
        const pool = relation.pool || columns[relation.from];
        if (!pool || !pool.length) {
          fail(`RELATION_SOURCE_INVALID: ${relation.from} sin valores`, `RELATION_SOURCE_INVALID: ${relation.from} has no values`);
        }
        value = pool[Math.floor(rng() * pool.length)];
      } else if (index < plan.length) {
        value = plan[index].value;
      } else {
        value = field.nullable && rng() < nullRate ? null : randomValue(field, rng);
      }
      if (field.unique) {
        const used = seen.get(field.name);
        let key = keyOf(value);
        let attempts = 0;
        while (used.has(key) && attempts < 50) {
          if (field.type === 'string' || field.type === 'email') {
            value = `${value}_${index}_${attempts}`;
          } else if (field.type === 'uuid') {
            value = randomValue(field, rng);
          } else {
            break;
          }
          key = keyOf(value);
          attempts++;
        }
        if (used.has(key)) {
          fail(`UNIQUE_RANGE_EXHAUSTED: ${field.name}`, `UNIQUE_RANGE_EXHAUSTED: ${field.name}`);
        }
        used.add(key);
      }
      values[index] = value;
      if (index < plan.length) {
        edgeCasesFound.push({row: index + 1, field: field.name, value, reason: plan[index].reason});
      }
    }
    columns[field.name] = values;
  }

  const rows = [];
  for (let index = 0; index < count; index++) {
    const row = {};
    for (const field of fields) row[field.name] = columns[field.name][index];
    rows.push(row);
  }
  const fingerprint = sha256(JSON.stringify(rows));
  const content = serialize(rows, fields, format, table, seed, fingerprint);
  if (utf8Bytes(content).length > MAX_OUTPUT_BYTES) {
    fail('La salida supera 2 MiB; reduce count o longitud', 'Output exceeds 2 MiB; reduce count or length');
  }
  if (edgeCases && !edgeCasesFound.length) {
    warnings.push(both('No se generaron casos límite.', 'No edge cases were generated.'));
  }
  return {rows, content, fingerprint, edgeCases: edgeCasesFound, warnings};
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function sqlLiteral(value, type) {
  if (value === null) return 'NULL';
  if (type === 'bool') return value ? 'TRUE' : 'FALSE';
  if (type === 'int' || type === 'float') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function serialize(rows, fields, format, table, seed, fingerprint) {
  if (format === 'json') return `${JSON.stringify(rows, null, 2)}\n`;
  if (format === 'csv') {
    const header = fields.map(field => csvCell(field.name)).join(',');
    const lines = rows.map(row => fields.map(field => csvCell(row[field.name])).join(','));
    return `${[header].concat(lines).join('\n')}\n`;
  }
  const columns = fields.map(field => `"${field.name}"`).join(', ');
  const tuples = rows.map(row => `(${fields.map(field => sqlLiteral(row[field.name], field.type)).join(', ')})`).join(',\n');
  const comment = `-- test-fixture-forge | seed: ${JSON.stringify(asText(seed))} | rows: ${rows.length} | fingerprint: ${fingerprint}`;
  return `${comment}\nINSERT INTO "${table}" (${columns}) VALUES\n${tuples};\n`;
}

function buildRecipe(args, fields, relations, seed, format, count, table, edgeCases, nullRate, generated, output) {
  return {
    version: RECIPE_VERSION,
    tool: 'test-fixture-forge',
    createdAt: nowIso(),
    seed,
    format,
    count,
    table,
    fields,
    relations,
    edge_cases: edgeCases,
    null_rate: nullRate,
    fingerprint: generated.fingerprint,
    bytes: utf8Bytes(generated.content).length,
    output: output || null
  };
}

async function writeText(path, data, labelEs, labelEn) {
  try {
    await chrome.antigem.writeFile({path, data, encoding: 'utf8'});
  } catch (error) {
    fail(`No se pudo escribir ${labelEs}: ${error.message}`, `Could not write ${labelEn}: ${error.message}`);
  }
}

async function backupIfExists(path) {
  try {
    await chrome.antigem.copyFile({from: path, to: `${path}.bak`});
    return `${path}.bak`;
  } catch (_) {
    return null;
  }
}

function commonArgs(args) {
  const fieldsRaw = Array.isArray(args.fields) ? args.fields : [];
  if (!fieldsRaw.length) fail('Falta fields con al menos un campo', 'fields needs at least one field');
  if (fieldsRaw.length > MAX_FIELDS) fail(`Máximo ${MAX_FIELDS} campos`, `Maximum ${MAX_FIELDS} fields`);
  const fields = fieldsRaw.map((field, index) => normalizeField(field, index));
  const relations = normalizeRelations(args.relations, fields);
  const format = asText(args.format || 'json').trim().toLowerCase();
  if (!FORMATS.includes(format)) fail(`Formato no soportado: ${format}`, `Unsupported format: ${format}`);
  const table = asText(args.table || 'fixture').trim() || 'fixture';
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) fail(`Tabla inválida: ${table}`, `Invalid table: ${table}`);
  const count = clampInt(args.count, 1, MAX_ROWS, 20);
  const edgeCases = args.edge_cases !== false;
  const nullNumber = Number(args.null_rate);
  const nullRate = Number.isFinite(nullNumber) ? Math.min(0.5, Math.max(0, nullNumber)) : 0;
  return {seed: args.seed == null ? DEFAULT_SEED : asText(args.seed), format, fields, relations,
    count, table, edgeCases, nullRate};
}

async function fixtureGenerate(args) {
  const config = commonArgs(args);
  const previewRows = clampInt(args.preview_rows, 1, MAX_PREVIEW, 5);
  const generated = generateData(config);
  const output = args.output == null || asText(args.output).trim() === '' ? null :
    normalizePath(args.output, 'la ruta de salida', 'output path', ['.json', '.csv', '.sql']);
  const recipePath = args.recipe == null || asText(args.recipe).trim() === '' ?
    (output ? `${output}.fixture.json` : null) :
    normalizePath(args.recipe, 'la ruta de la receta', 'recipe path', '.fixture.json');
  const recipe = buildRecipe(args, config.fields, config.relations, config.seed, config.format,
    config.count, config.table, config.edgeCases, config.nullRate, generated, output);
  const dryRun = args.dry_run !== false;
  const backups = [];
  if (output && !dryRun) {
    backups.push(await backupIfExists(output));
    await writeText(output, generated.content, 'la salida', 'the output');
    if (!recipePath) fail('Falta la ruta de la receta', 'Recipe path is required');
    backups.push(await backupIfExists(recipePath));
    await writeText(recipePath, `${JSON.stringify(recipe, null, 2)}\n`, 'la receta', 'the recipe');
  }
  const truncated = utf8Bytes(generated.content).length > MAX_RETURN_BYTES;
  return {
    ok: true,
    seed: config.seed,
    format: config.format,
    count: config.count,
    table: config.table,
    fingerprint: generated.fingerprint,
    bytes: recipe.bytes,
    preview: generated.rows.slice(0, previewRows),
    edgeCases: generated.edgeCases,
    warnings: generated.warnings,
    content: truncated ? generated.content.slice(0, MAX_RETURN_BYTES) : generated.content,
    contentTruncated: truncated,
    output,
    recipePath: output ? recipePath : null,
    recipe,
    dry_run: dryRun,
    written: Boolean(output && !dryRun),
    backups: backups.filter(Boolean),
    message: both(`Fixture de ${config.count} filas listo; huella ${generated.fingerprint}.`,
      `Fixture with ${config.count} rows ready; fingerprint ${generated.fingerprint}.`)
  };
}

async function fixtureVerify(args) {
  const recipePath = normalizePath(args.recipe, 'la ruta de la receta', 'recipe path', '.fixture.json');
  let recipe;
  try {
    recipe = JSON.parse(await chrome.antigem.readFile({path: recipePath, encoding: 'utf8'}));
  } catch (error) {
    fail(`No se pudo leer la receta: ${error.message}`, `Could not read the recipe: ${error.message}`);
  }
  if (!recipe || recipe.version !== RECIPE_VERSION || recipe.tool !== 'test-fixture-forge') {
    fail('Receta no válida de test-fixture-forge', 'Not a valid test-fixture-forge recipe');
  }
  const config = commonArgs({
    seed: recipe.seed,
    format: recipe.format,
    fields: recipe.fields,
    relations: recipe.relations,
    count: recipe.count,
    table: recipe.table,
    edge_cases: recipe.edge_cases,
    null_rate: recipe.null_rate
  });
  const generated = generateData(config);
  let fileMatches = null;
  if (recipe.output) {
    try {
      const actual = await chrome.antigem.readFile({path: recipe.output, encoding: 'utf8'});
      fileMatches = actual === generated.content;
    } catch (_) {
      fileMatches = false;
    }
  }
  const deterministic = generated.fingerprint === recipe.fingerprint;
  return {
    ok: true,
    recipe: recipePath,
    seed: config.seed,
    rows: config.count,
    fingerprintExpected: recipe.fingerprint,
    fingerprintActual: generated.fingerprint,
    deterministic,
    fileMatches,
    output: recipe.output || null,
    edgeCases: generated.edgeCases.length,
    message: deterministic ?
      both('Fixture reproducible: la huella coincide.', 'Reproducible fixture: fingerprint matches.') :
      both('El fixture NO es reproducible: la huella cambió.', 'Fixture is NOT reproducible: fingerprint changed.')
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const args = message.args || {};
    if (message.tool === 'fixture_generate') return await fixtureGenerate(args);
    if (message.tool === 'fixture_verify') return await fixtureVerify(args);
    throw new Error(`Unknown tool: ${message.tool}`);
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{type: 'text', text: error && error.message ? error.message : String(error)}]
  }));
  return true;
});
