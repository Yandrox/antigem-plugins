'use strict';

// json-pointer-editor — edición precisa de JSON local con JSON Pointer (RFC 6901).
// Sin red ni librerías: solo chrome.antigem (permiso antigemFiles) y JavaScript puro.
// Toda escritura es explícita: dry_run por defecto, backup opcional y diff antes de escribir.

const OPS = ['set', 'add', 'remove', 'test'];
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_RETURN_BYTES = 64 * 1024;
const MAX_DIFF_LINES = 40;
const MAX_CONTEXT_LINES = 3;
const MAX_LIST_ITEMS = 50;
const MAX_OPS = 50;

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
  const out = new Uint8Array(escaped.length);
  for (let index = 0; index < escaped.length; index++) out[index] = escaped.charCodeAt(index) & 0xff;
  return out;
}

function normalizePath(value, labelEs, labelEn) {
  const raw = asText(value).trim();
  if (!raw) fail(`Falta ${labelEs}`, `${labelEn} is required`);
  if (raw.includes('..')) fail(`${labelEs} no puede contener ..`, `${labelEn} cannot contain ..`);
  if (!/^(~\/|\/sdcard\/|\/data\/)/.test(raw)) {
    fail(`${labelEs} debe empezar por ~/, /sdcard/ o /data/`,
      `${labelEn} must start with ~/, /sdcard/ or /data/`);
  }
  if (!raw.toLowerCase().endsWith('.json')) {
    fail(`${labelEs} debe terminar en .json`, `${labelEn} must end in .json`);
  }
  return raw;
}

// RFC 6901: "" es la raíz; cada token va tras "/" y ~1 => "/", ~0 => "~".
function parsePointer(value) {
  const raw = asText(value);
  if (raw === '') return [];
  if (!raw.startsWith('/')) {
    fail('El puntero debe empezar por / o ser una cadena vacía para la raíz',
      'Pointer must start with / or be an empty string for the root');
  }
  return raw.slice(1).split('/').map(token => {
    if (/~(?![01])/.test(token)) {
      fail(`Escape ~ inválido en el puntero: ${token}`, `Invalid ~ escape in pointer: ${token}`);
    }
    return token.replace(/~1/g, '/').replace(/~0/g, '~');
  });
}

function isIndex(token) {
  return /^(0|[1-9][0-9]*)$/.test(token);
}

function clone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function deepEqual(left, right) {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((item, index) => deepEqual(item, right[index]));
  }
  if (left && right && typeof left === 'object' && typeof right === 'object') {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    if (leftKeys.length !== rightKeys.length) return false;
    return leftKeys.every((key, index) => key === rightKeys[index] && deepEqual(left[key], right[key]));
  }
  return false;
}

function traverseParent(document, tokens) {
  let node = document;
  for (let index = 0; index < tokens.length - 1; index++) {
    const token = tokens[index];
    if (Array.isArray(node)) {
      if (!isIndex(token)) fail(`Token de array inválido en el puntero: ${token}`, `Invalid array token in pointer: ${token}`);
      const position = Number(token);
      if (position >= node.length) fail(`Índice fuera de rango en el puntero: ${token}`, `Pointer index out of range: ${token}`);
      node = node[position];
    } else if (node && typeof node === 'object') {
      if (!hasOwn(node, token)) fail(`No existe la clave intermedia: ${token}`, `Missing intermediate key: ${token}`);
      node = node[token];
    } else {
      fail(`No se puede atravesar un valor primitivo en: ${token}`, `Cannot traverse a primitive at: ${token}`);
    }
  }
  return node;
}

function locate(document, tokens, allowAppend) {
  if (tokens.length === 0) return {found: true, value: document, root: true};
  const parent = traverseParent(document, tokens);
  const token = tokens[tokens.length - 1];
  if (Array.isArray(parent)) {
    if (token === '-' && allowAppend) return {found: false, parent, token, append: true, array: true};
    if (!isIndex(token)) fail(`Token de array inválido en el puntero: ${token}`, `Invalid array token in pointer: ${token}`);
    const index = Number(token);
    if (index >= parent.length) return {found: false, parent, token, index, array: true};
    return {found: true, parent, token, index, value: parent[index], array: true};
  }
  if (parent && typeof parent === 'object') {
    const found = hasOwn(parent, token);
    return {found, parent, token, value: found ? parent[token] : undefined, array: false};
  }
  fail('El destino del puntero no es un objeto ni un array', 'Pointer target is neither an object nor an array');
}

function requireValue(source, op) {
  if (!hasOwn(source, 'value')) {
    fail(`La operación ${op} necesita un campo value`, `Operation ${op} requires a value field`);
  }
  return clone(source.value);
}

function applyOperation(document, raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const op = asText(source.op == null ? source.operation : source.op).trim().toLowerCase();
  if (!OPS.includes(op)) {
    fail(`Operación no soportada: ${op || '(vacía)'}`, `Unsupported operation: ${op || '(empty)'}`);
  }
  const pointer = asText(source.pointer == null ? source.path : source.pointer);
  const tokens = parsePointer(pointer);

  if (op === 'test') {
    const expected = requireValue(source, op);
    const location = locate(document, tokens, false);
    if (!location.found || !deepEqual(location.value, expected)) {
      fail(`test falló en ${pointer || '/'}`, `test failed at ${pointer || '/'}`);
    }
    return {op, pointer: pointer || '/', changed: false};
  }

  if (op === 'remove') {
    if (tokens.length === 0) fail('No se puede eliminar el documento raíz', 'Cannot remove the root document');
    const location = locate(document, tokens, false);
    if (!location.found) fail(`No existe el destino: ${pointer}`, `Target does not exist: ${pointer}`);
    if (location.array) location.parent.splice(location.index, 1);
    else delete location.parent[location.token];
    return {op, pointer, changed: true};
  }

  if (op === 'set') {
    const value = requireValue(source, op);
    if (tokens.length === 0) return {op, pointer: '/', changed: true, rootReplacement: value};
    const location = locate(document, tokens, false);
    if (!location.found) fail(`set requiere un destino existente: ${pointer}`, `set requires an existing target: ${pointer}`);
    if (location.array) location.parent[location.index] = value;
    else location.parent[location.token] = value;
    return {op, pointer: pointer || '/', changed: true};
  }

  // add: en arrays inserta (o "-"), en objetos crea o reemplaza la clave.
  const value = requireValue(source, op);
  if (tokens.length === 0) return {op, pointer: '/', changed: true, rootReplacement: value};
  const location = locate(document, tokens, true);
  if (location.array) {
    if (location.append) location.parent.push(value);
    else if (isIndex(location.token) && location.index <= location.parent.length) {
      location.parent.splice(location.index, 0, value);
    } else {
      fail(`Índice de add inválido: ${location.token}`, `Invalid add index: ${location.token}`);
    }
  } else {
    location.parent[location.token] = value;
  }
  return {op, pointer, changed: true};
}

function detectIndent(text) {
  const match = /\n(\t+| {2,})\S/.exec(text);
  if (!match) return 2;
  return match[1][0] === '\t' ? '\t' : match[1].length;
}

function serialize(document, indent, trailingNewline) {
  const text = JSON.stringify(document, null, indent);
  return trailingNewline ? `${text}\n` : text;
}

function lineDiff(before, after) {
  if (before === after) return {changed: false, removedCount: 0, addedCount: 0};
  const left = before.split('\n');
  const right = after.split('\n');
  let start = 0;
  while (start < left.length && start < right.length && left[start] === right[start]) start++;
  let endLeft = left.length - 1;
  let endRight = right.length - 1;
  while (endLeft >= start && endRight >= start && left[endLeft] === right[endRight]) {
    endLeft--;
    endRight--;
  }
  const removed = left.slice(start, endLeft + 1);
  const added = right.slice(start, endRight + 1);
  return {
    changed: true,
    startLine: start + 1,
    removedCount: removed.length,
    addedCount: added.length,
    removed: removed.slice(0, MAX_DIFF_LINES),
    added: added.slice(0, MAX_DIFF_LINES),
    truncated: removed.length > MAX_DIFF_LINES || added.length > MAX_DIFF_LINES,
    contextBefore: left.slice(Math.max(0, start - MAX_CONTEXT_LINES), start),
    contextAfter: left.slice(endLeft + 1, endLeft + 1 + MAX_CONTEXT_LINES)
  };
}

async function readJson(path) {
  let text;
  try {
    text = await chrome.antigem.readFile({path, encoding: 'utf8'});
  } catch (error) {
    fail(`No se pudo leer ${path}: ${error.message}`, `Could not read ${path}: ${error.message}`);
  }
  if (utf8Bytes(text).length > MAX_FILE_BYTES) {
    fail('El archivo supera el límite de 4 MiB', 'File exceeds the 4 MiB limit');
  }
  let document;
  try {
    document = JSON.parse(text);
  } catch (error) {
    fail(`JSON no válido en ${path}: ${error.message}`, `Invalid JSON in ${path}: ${error.message}`);
  }
  return {text, document, indent: detectIndent(text), trailingNewline: /\n$/.test(text)};
}

async function writeText(path, content) {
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

function truncateContent(text) {
  const bytes = utf8Bytes(text);
  return {
    content: bytes.length > MAX_RETURN_BYTES ? asText(text).slice(0, MAX_RETURN_BYTES) : text,
    contentTruncated: bytes.length > MAX_RETURN_BYTES
  };
}

function normalizeOperations(args) {
  if (Array.isArray(args.ops)) {
    if (args.ops.length === 0) fail('La lista ops está vacía', 'ops list is empty');
    if (args.ops.length > MAX_OPS) fail(`Máximo ${MAX_OPS} operaciones por llamada`, `Maximum ${MAX_OPS} operations per call`);
    return args.ops;
  }
  if (hasOwn(args, 'op') || hasOwn(args, 'operation')) return [{op: args.op, pointer: args.pointer, value: args.value}];
  fail('Falta op o una lista ops', 'Provide op or an ops list');
}

function operationResult(args) {
  const path = normalizePath(args.path, 'la ruta del JSON', 'JSON path');
  return readJson(path).then(file => ({path, file}));
}

async function pointerGet(args) {
  const {path, file} = await operationResult(args);
  const tokens = parsePointer(args.pointer == null ? '' : args.pointer);
  const location = locate(file.document, tokens, false);
  if (!location.found) fail(`No existe el destino: ${asText(args.pointer)}`, `Target does not exist: ${asText(args.pointer)}`);
  const value = clone(location.value);
  const preview = truncateContent(JSON.stringify(value, null, 2));
  return {
    ok: true,
    tool: 'pointer_get',
    path,
    pointer: asText(args.pointer) || '/',
    type: Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value,
    value,
    preview: preview.content,
    previewTruncated: preview.contentTruncated,
    message: both(`Valor leído de ${asText(args.pointer) || '/'}`, `Value read from ${asText(args.pointer) || '/'}`)
  };
}

async function pointerList(args) {
  const {path, file} = await operationResult(args);
  const tokens = parsePointer(args.pointer == null ? '' : args.pointer);
  const location = locate(file.document, tokens, false);
  if (!location.found) fail(`No existe el destino: ${asText(args.pointer)}`, `Target does not exist: ${asText(args.pointer)}`);
  const node = location.value;
  const items = [];
  let type = node === null ? 'null' : typeof node;
  if (Array.isArray(node)) {
    type = 'array';
    for (let index = 0; index < Math.min(node.length, MAX_LIST_ITEMS); index++) {
      items.push({key: String(index), type: Array.isArray(node[index]) ? 'array' : node[index] === null ? 'null' : typeof node[index]});
    }
  } else if (node && typeof node === 'object') {
    type = 'object';
    for (const key of Object.keys(node).slice(0, MAX_LIST_ITEMS)) {
      items.push({key, type: Array.isArray(node[key]) ? 'array' : node[key] === null ? 'null' : typeof node[key]});
    }
  }
  const total = Array.isArray(node) ? node.length : node && typeof node === 'object' ? Object.keys(node).length : 0;
  return {
    ok: true,
    tool: 'pointer_list',
    path,
    pointer: asText(args.pointer) || '/',
    type,
    total,
    items,
    truncated: total > items.length,
    message: both(`${total} elementos listados`, `${total} items listed`)
  };
}

async function pointerTest(args) {
  const {path, file} = await operationResult(args);
  const tokens = parsePointer(args.pointer == null ? '' : args.pointer);
  const expected = requireValue(args, 'test');
  const location = locate(file.document, tokens, false);
  const match = location.found && deepEqual(location.value, expected);
  return {
    ok: true,
    tool: 'pointer_test',
    path,
    pointer: asText(args.pointer) || '/',
    match,
    found: location.found,
    message: match ? both('El valor coincide', 'Value matches') : both('El valor NO coincide', 'Value does NOT match')
  };
}

async function pointerEdit(args) {
  const path = normalizePath(args.path, 'la ruta del JSON', 'JSON path');
  const output = args.output == null || asText(args.output).trim() === '' ? null :
    normalizePath(args.output, 'la ruta de salida', 'output path');
  const dryRun = args.dry_run !== false;
  const backup = args.backup !== false;
  const file = await readJson(path);
  const operations = normalizeOperations(args);

  let working = clone(file.document);
  const applied = [];
  for (const raw of operations) {
    const result = applyOperation(working, raw);
    // add/set sobre la raíz: reemplaza todo el documento.
    if (result.rootReplacement !== undefined) working = clone(result.rootReplacement);
    applied.push({op: result.op, pointer: result.pointer, changed: result.changed});
  }

  const content = serialize(working, file.indent, file.trailingNewline);
  const diff = lineDiff(file.text, content);
  let backupPath = null;
  let written = false;
  const target = output || path;
  if (!dryRun && diff.changed) {
    backupPath = await backupIfExists(target, backup);
    await writeText(target, content);
    written = true;
  }
  const preview = truncateContent(content);
  const finalLocation = operations.length === 1 ? locate(working, parsePointer(asText(operations[0].pointer)), true) : null;
  return {
    ok: true,
    tool: 'pointer_edit',
    path,
    output: output || null,
    target,
    operations: applied,
    operationCount: applied.length,
    before: truncateContent(file.text).content,
    after: preview.content,
    contentTruncated: preview.contentTruncated,
    diff,
    valueAtPointer: finalLocation && finalLocation.found ? clone(finalLocation.value) : null,
    dry_run: dryRun,
    written,
    backup: backupPath,
    message: dryRun ?
      both('Vista previa: no se escribió nada', 'Preview only: nothing was written') :
      (written ? both('JSON escrito y verificado', 'JSON written and verified') :
        both('Sin cambios: no hizo falta escribir', 'No changes: no write needed'))
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const args = message.args || {};
    if (message.tool === 'pointer_get') return await pointerGet(args);
    if (message.tool === 'pointer_list') return await pointerList(args);
    if (message.tool === 'pointer_test') return await pointerTest(args);
    if (message.tool === 'pointer_edit') return await pointerEdit(args);
    throw new Error(`Unknown tool: ${message.tool}`);
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{type: 'text', text: error && error.message ? error.message : String(error)}]
  }));
  return true;
});
