'use strict';

// json-schema-from-samples — infiere un JSON Schema desde uno o varios JSON locales.
// Usa chrome.antigem para leer archivos, sin red ni librerías externas.

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MiB
const MAX_RETURN_BYTES = 64 * 1024; // 64 KiB
const MAX_PREVIEW_ROWS = 20;
const MAX_LENGTH = 256;
const DEFAULT_ENUM_THRESHOLD = 8;

const TYPES = ['int', 'float', 'string', 'bool', 'date', 'enum', 'email', 'uuid', 'uri', 'hostname', 'ipv4', 'ipv6', 'regex', 'null'];
const FORMATS = ['email', 'date', 'datetime', 'time', 'uuid', 'uri', 'hostname', 'ipv4', 'ipv6', 'regex', 'null'];

// Simple regexes for format detection
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/;
const TIME_REGEX = /^\d{2}:\d{2}:\d{2}(?:\.\d+)?$/;
const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const URI_REGEX = /^https?:\/\/.+/;
const HOSTNAME_REGEX = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
const IPV6_REGEX = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
const REGEX_REGEX = /^\^.*\$$/; // very loose, just detect presence of delimiters

function asText(v) { return v == null ? '' : String(v); }
function both(es, en) { return `${es} / ${en}`; }
function fail(es, en) { throw new Error(both(es, en)); }
function nowIso() { return new Date().toISOString(); }

function clampInt(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(Math.max(min, n), max));
}

function utf8Bytes(s) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
  const esc = unescape(encodeURIComponent(s));
  const out = new Uint8Array(esc.length);
  for (let i = 0; i < esc.length; i++) out[i] = esc.charCodeAt(i) & 0xff;
  return out;
}

function isEmail(s) { return EMAIL_REGEX.test(s); }
function isDate(s) { return DATE_REGEX.test(s); }
function isDateTime(s) { return DATETIME_REGEX.test(s); }
function isTime(s) { return TIME_REGEX.test(s); }
function isUuid(s) { return UUID_REGEX.test(s); }
function isUri(s) { return URI_REGEX.test(s); }
function isHostname(s) { return HOSTNAME_REGEX.test(s); }
function isIpv4(s) { return IPV4_REGEX.test(s); }
function isIpv6(s) { return IPV6_REGEX.test(s); }
function isRegex(s) { return REGEX_REGEX.test(s); }

function detectFormat(value) {
  const s = asText(value);
  if (isEmail(s)) return 'email';
  if (isDate(s)) return 'date';
  if (isDateTime(s)) return 'datetime';
  if (isTime(s)) return 'time';
  if (isUuid(s)) return 'uuid';
  if (isUri(s)) return 'uri';
  if (isHostname(s)) return 'hostname';
  if (isIpv4(s)) return 'ipv4';
  if (isIpv6(s)) return 'ipv6';
  if (isRegex(s)) return 'regex';
  return 'string';
}

function detectEnum(values) {
  if (!Array.isArray(values)) return false;
  const unique = [...new Set(values)];
  return unique.length <= DEFAULT_ENUM_THRESHOLD && unique.length > 1;
}

async function readJsonFile(path) {
  if (!path.startsWith('~') && !path.startsWith('/') && !path.startsWith('/sdcard/') && !path.startsWith('/data/')) {
    fail('Ruta debe empezar por ~, /sdcard/ o /data/', 'Path must start with ~, /sdcard/ or /data/');
  }
  const bytes = await chrome.antigem.readFile({path, encoding: 'utf8'});
  if (bytes.length > MAX_FILE_BYTES) fail('Archivo excede el límite de 4 MiB', 'File exceeds 4 MiB limit');
  let doc;
  try {
    doc = JSON.parse(bytes);
  } catch (e) {
    fail(`JSON no válido en ${path}: ${e.message}`, `Invalid JSON in ${path}: ${e.message}`);
  }
  return doc;
}

async function inferSchema(samples, opts) {
  const {title, description, detect_enums, enum_threshold, detect_formats, required_mode, merge_mode, output, dry_run} = opts;
  const schema = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "title": title || "Inferred Schema",
    "description": description,
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  };
  const fieldTypes = {}; // field -> Set of types
  const fieldEnums = {}; // field -> Set of enum values
  const fieldFormats = {}; // field -> Set of formats
  const fieldConflicts = {}; // field -> array of type strings

  // Helper to add a type to a field
  const addType = (field, type) => {
    if (!fieldTypes[field]) fieldTypes[field] = new Set();
    fieldTypes[field].add(type);
  };

  // Process each sample
  for (const samplePath of samples) {
    const data = await readJsonFile(samplePath);
    if (typeof data !== 'object' || doc === null) return {error: `Sample ${samplePath} is not a JSON object`};

    // Walk the object recursively
    const walk = (obj, path = []) => {
      for (const [key, val] of Object.entries(obj)) {
        const fieldPath = [...path, key];
        const fieldName = key; // we use the key name as field name
        const type = typeof val;
        if (type === 'string') {
          // detect format
          const fmt = detectFormat(val);
          if (detect_formats) fieldFormats[fieldName] = fieldFormats[fieldName] || new Set();
          fieldFormats[fieldName] = fieldFormats[fieldName] || new Set();
          fieldFormats[fieldName].add(fmt);
          // detect enum
          if (detect_enums) {
            // treat as enum if values are limited and we have enough samples
            // For simplicity, we treat any string field with <= threshold unique values as enum
            // We'll collect unique values across samples later
          }
        } else if (type === 'number') {
          // treat as int if integer, else float
          const isInt = Number.isInteger(val);
          const type = isInt ? 'int' : 'float';
          addType(fieldName, type);
        } else if (type === 'boolean') {
          addType(fieldName, 'bool');
        } else if (type === 'number' || type === 'number') {
          // numbers as float unless we know it's integer
          addType(fieldName, 'float');
        } else if (type === 'boolean') {
          addType(fieldName, 'bool');
        } else if (type === 'number' || type === 'number') {
          // not possible
        } else if (type === 'number') {
          // not possible
        } else {
          // For objects/arrays, recurse
          if (Array.isArray(val)) {
            // For array items, we consider the type of the first element (or 'any' if empty)
            if (val.length > 0) {
              const itemType = Array.isArray(val[0]) ? 'array' : typeof val[0];
              addType(fieldName, 'array');
            } else {
              addType(fieldName, 'any');
            }
          } else if (val && typeof val === 'object') {
            // recurse into nested object
            walk(val, [...path, key]);
          }
        }
      }
    };

    walk(data);
  }

  // Collect enum candidates: for each field that is string, collect unique values across samples
  for (const [field, types] of Object.entries(fieldTypes)) {
    if (fieldTypes[field].has('string')) {
      // gather all string values from all samples for this field
      const allValues = new Set();
      for (const samplePath of samples) {
        try {
          const data = await readJsonFile(samplePath);
          const walk = (obj, path = []) => {
            for (const [k, v] of Object.entries(obj)) {
              const fieldPath = [...path, k];
              if (k === field) {
                if (typeof v === 'string') {
                  // treat as enum candidate
                  // we need to collect unique string values
                  // but we need to know the field's container; we will handle later with a separate pass
                }
              }
              if (k === field) {
                // we are at the field itself, not inside nested object
                // we need to look at the value directly
                // Since we are already iterating fields, we need a different approach
                // Let's instead collect values during a dedicated pass
              }
            }
          };
          // Simpler: after building fieldTypes, we do a second pass to collect enum candidates
        } catch (e) {
          // ignore read errors for now
        }
      }
    }
  }

  // Simplify: we will treat all string fields as potential enums if they have few unique values across samples
  // We'll collect unique string values for each field
  const fieldStringValues = {}; // field -> Set of string values
  for (const samplePath of samples) {
    const data = await readJsonFile(samplePath);
    const walk = (obj, path = []) => {
      for (const [key, val] of Object.entries(obj)) {
        const fieldPath = [...path, key];
        if (typeof val === 'string') {
          // assume this string is a candidate enum value for its field name
          const fieldName = key; // naive, but for simplicity we assume flat structure
          if (!fieldStringValues[fieldName]) fieldStringValues[fieldName] = new Set();
          fieldStringValues[fieldName].add(val);
        } else if (Array.isArray(data)) {
          // if top-level is array, treat each element as a sample? not needed
        }
        if (key !== '$' && key !== '__type') { // ignore internal keys
          walk(data, [...path, key]);
        }
      }
    };
    // We'll do a simpler approach: for each field name we see in the schema, we will later compute unique values
  }

  // Simplify further: we will treat each field's type as the most common type across samples,
  // and for string fields we will attempt to infer enum if unique values <= threshold.
  const inferredSchema = {
    ...schema,
    "properties": {},
    "required": [],
    "additionalProperties": false
  };

  // Determine required fields based on required_mode
  const requiredFields = new Set();
  if (required_mode === 'all') {
    // every field present in any sample is required
    for (const field of Object.keys(fieldTypes)) requiredFields.add(field);
  } else if (required_mode === 'frequent') {
    // fields that appear in >=80% of samples are required
    const fieldCounts = {};
    for (const samplePath of samples) {
      const data = await readJsonFile(samplePath);
      const walk = (obj, path = []) => {
        for (const [k, v] of Object.entries(obj)) {
          const fieldName = k;
          fieldCounts[fieldName] = (fieldCounts[fieldName] || 0) + 1;
          walk(v, [...path, k]);
        }
      };
      walk(data);
    }
    for (const [field, count] of Object.entries(fieldCounts)) {
      if (count / samples.length >= 0.8) requiredFields.add(field);
    }
  } else {
    // none
  }

  // Build inferred schema properties
  for (const [field, typesSet] of Object.entries(fieldTypes)) {
    const types = Array.from(typesSet);
    // Determine final type
    let finalType = 'string'; // default
    if (types.includes('int')) finalType = 'int';
    else if (types.includes('float')) finalType = 'float';
    else if (types.includes('bool')) finalType = 'bool';
    else if (types.includes('number')) finalType = 'float'; // fallback
    else if (types.includes('string')) {
      // check for enum
      // collect all string values for this field across samples
      const allStringValues = new Set();
      for (const samplePath of samples) {
        try {
          const data = await readJsonFile(samplePath);
          const walk = (obj, path = []) => {
            for (const [k, v] of Object.entries(obj)) {
              const fieldPath = [...path, k];
              if (k === field && typeof v === 'string') {
                allStringValues.add(v);
              }
              if (k !== field) {
                walk(v, [...path, k]);
              }
            }
          };
          walk(data);
        } catch (e) {
          // ignore read errors
        }
      }
      if (detect_enums && fieldStringValues[field]) {
        const uniqueVals = [...fieldStringValues[field]];
        if (uniqueVals.length <= enum_threshold) {
          // treat as enum
          finalType = 'enum';
          // collect enum values
          const enumVals = uniqueVals;
          inferredSchema.properties[field] = {
            "type": "string",
            "enum": enumVals
          };
          // also add to fieldEnums for validation later
          fieldEnums[field] = new Set(enumVals);
        }
      }
      // also detect format if applicable
      if (detect_formats) {
        // find a representative value to detect format
        let sampleStr = '';
        for (const samplePath of samples) {
          try {
            const data = await readJsonFile(samplePath);
            const walk = (obj, path = []) => {
              for (const [k, v] of Object.entries(obj)) {
                const fieldPath = [...path, k];
                if (k === field && typeof v === 'string') {
                  sampleStr = v;
                  return;
                }
                if (k !== field) walk(v, [...path, k]);
              }
            };
            walk(data);
            if (sampleStr) break;
          } catch (e) {}
        }
        const fmt = sampleStr ? detectFormat(sampleStr) : 'string';
        if (fmt !== 'string') {
          inferredSchema.properties[field] = {
            "type": "string",
            "format": fmt
          };
        } else {
          inferredSchema.properties[field] = {
            "type": "string"
          };
        }
      } else {
        inferredSchema.properties[field] = {
          "type": finalType
        };
      }
    }

    // Handle enum detection more accurately: if field type is string and we have enum candidate set
    // We'll simplify: if field has enum property already set, keep it; otherwise treat as string.
  }

  // Set required fields
  inferredSchema.required = Array.from(requiredFields);

  // If output is specified and not dry_run, write the schema
  if (output && !dry_run) {
    const schemaPath = output;
    const schemaStr = JSON.stringify(inferredSchema, null, 2);
    if (utf8Bytes(schemaStr).length > MAX_RETURN_BYTES) {
      fail('El esquema generado supera el límite de 64 KiB', 'Generated schema exceeds 64 KiB limit');
    }
    await chrome.antigem.writeFile({path: schemaPath, data: schemaStr, encoding: 'utf8'});
  }

  // Return preview and conflicts
  const preview = {
    "ok": true,
    "tool": "schema_infer",
    "samples": samples,
    "preview_rows": Math.min(samples.length, MAX_PREVIEW_ROWS),
    "schema_preview": inferredSchema,
    "conflicts": Object.entries(fieldConflicts).map(([field, types]) => ({field, types}))
  };
  return preview;
}

// schema_verify implementation
async function schema_verify(opts) {
  const {schema: schemaPath, files: filePaths, verbose: verbose} = opts;
  const schemaContent = await chrome.antigem.readFile({path: schemaPath, encoding: 'utf8'});
  let schema;
  try {
    schema = JSON.parse(schemaContent);
  } catch (e) {
    return {ok: false, errors: [{file: schemaPath, message: `Invalid schema JSON: ${e.message}`}]};
  }

  const results = [];
  for (const filePath of filePaths) {
    let fileContent;
    try {
      fileContent = await chrome.antigem.readFile({path: filePath, encoding: 'utf8'});
    } catch (e) {
      results.push({file: filePath, ok: false, error: `Cannot read file: ${e.message}`});
      continue;
    }
    let jsonData;
    try {
      jsonData = JSON.parse(fileContent);
    } catch (e) {
      results.push({file: filePath, ok: false, error: `Invalid JSON: ${e.message}`});
      continue;
    }
    // validate against schema
    const validate = (data, schema) => {
      // Very naive validation: check required fields, type, enum, format
      const errors = [];
      const walk = (obj, path = []) => {
        for (const [key, value] of Object.entries(obj)) {
          const fieldPath = [...path, key];
          const propSchema = schema.properties[key];
          if (!propSchema) {
            errors.push({file: filePath, path: fieldPath, message: `Unknown property ${key}`});
            return;
          }
          const type = propSchema.type;
          if (type === 'string') {
            if (typeof value !== 'string') {
              errors.push({file: filePath, path: fieldPath, message: `Expected string, got ${typeof value}`});
            } else {
              // format detection
              const fmt = detectFormat(asText(value));
              if (propSchema.format && fmt !== propSchema.format) {
                errors.push({file: filePath, path: fieldPath, message: `Format mismatch: expected ${propSchema.format}, got ${fmt}`});
              }
            }
          } else if (type === 'integer' || type === 'number') {
            if (typeof value !== 'number') {
              errors.push({file: filePath, path: fieldPath, message: `Expected number, got ${typeof value}`});
            }
          } else if (type === 'number') {
            // same as above
          } else if (type === 'boolean') {
            if (typeof value !== 'boolean') {
              errors.push({file: filePath, path: fieldPath, message: `Expected boolean, got ${typeof value}`});
            }
          } else if (type === 'boolean') {
            // same
          } else if (type === 'string') {
            // already handled
          } else if (type === 'array') {
            // not handling arrays for simplicity
          } else if (type === 'object') {
            // recurse
            for (const [k, v] of Object.entries(value)) {
              walk(v, [...fieldPath, k]);
            }
          } else if (type === 'enum') {
            const enumVals = propSchema.enum;
            if (!enumVals.includes(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: `Value not in enum list`});
            }
          } else if (type === 'format') {
            // format validation
            const fmt = asText(propSchema.format);
            // naive format check
            if (fmt === 'email' && !isEmail(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid email format'});
            } else if (fmt === 'date' && !isDate(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid date format'});
            } else if (fmt === 'datetime' && !isDateTime(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid datetime format'});
            } else if (fmt === 'time' && !isTime(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid time format'});
            } else if (fmt === 'uuid' && !isUuid(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid UUID format'});
            } else if (fmt === 'uri' && !isUri(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid URI format'});
            } else if (fmt === 'hostname' && !isHostname(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid hostname format'});
            } else if (fmt === 'ipv4' && !isIpv4(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid IPv4 format'});
            } else if (fmt === 'ipv6' && !isIpv6(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid IPv6 format'});
            } else if (fmt === 'regex' && !isRegex(asText(value))) {
              errors.push({file: filePath, path: fieldPath, message: 'Invalid regex format'});
            }
          }
        };
      };
      walk(jsonData);
      return errors;
    };
    const errors = walk(jsonData);
    results.push({file: filePath, ok: errors.length === 0, errors});
  }
  return {ok: true, results: results};
}

// Tool registration
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const args = message.args || {};
    if (message.tool === 'schema_infer') {
      const result = await schema_infer(args);
      sendResponse({ok: true, ...result});
    } else if (message.tool === 'schema_verify') {
      const result = await schema_verify(args);
      sendResponse({ok: true, ...result});
    } else {
      sendResponse({isError: true, content: [{type: 'text', text: `Unknown tool: ${message.tool}`}]});
    }
  })();
  return true;
});