'use strict';

// Plugin Profiler - auditoría estática y perfilado ligero de plugins AntiGem.
// Offline, sin deps. No ejecuta el plugin analizado.

const AUDITS_KEY = 'pp.audits';
const PROFILES_KEY = 'pp.profiles';
const LAST_AUDIT_KEY = 'pp.lastAudit';
const LAST_PROFILE_KEY = 'pp.lastProfile';
const MAX_STORE = 40;

function clamp(v, min, max, fb) { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb; }
function now() { return Date.now(); }
function txt(lang, es, en) { if (lang === 'es') return es; if (lang === 'en') return en; return `${es} / ${en}`; }
function langOf(args) { return ['es', 'en', 'both'].includes(args && args.language) ? args.language : 'both'; }
function makeId(p) { return `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }
function join(base, rel) { const clean = String(rel || '').replace(/^\/+/, ''); return clean ? `${String(base).replace(/\/+$/, '')}/${clean}` : String(base).replace(/\/+$/, ''); }
function bytesFmt(bytes) { const n = Number(bytes) || 0; if (n < 1024) return `${n} B`; const u = ['KiB', 'MiB', 'GiB']; let c = n / 1024, i = 0; while (c >= 1024 && i < u.length - 1) { c /= 1024; i++; } return `${c.toFixed(c >= 10 ? 0 : 1)} ${u[i]}`; }
function addFinding(arr, severity, code, es, en, path, evidence) {
  arr.push({severity, code, path: String(path || ''), message: en, message_es: es, evidence: evidence ? String(evidence).slice(0, 240) : ''});
}

async function load(key, fb) { const v = await chrome.storage.local.get(key); return Object.prototype.hasOwnProperty.call(v, key) ? v[key] : fb; }
async function save(key, value) { await chrome.storage.local.set({[key]: value}); }
async function pushList(key, item, max) {
  const list = await load(key, []);
  list.unshift(item);
  if (list.length > max) list.length = max;
  await save(key, list);
}

async function readText(path) {
  try { return String(await chrome.antigem.readFile({path, encoding: 'utf8'})); } catch (_) { return null; }
}
async function statPath(path) {
  try { return await chrome.antigem.stat({path}); } catch (_) { return null; }
}
async function listDir(path) {
  try { return await chrome.antigem.listFiles({path, limit: 2000}); } catch (_) { return null; }
}

function normalizePath(p) { return String(p || '').trim().replace(/\/+$/, ''); }

async function resolvePluginPath(args) {
  const direct = typeof args.path === 'string' ? normalizePath(args.path) : '';
  if (direct) {
    const st = await statPath(direct);
    if (st) return {path: String(st.path || direct), source: 'path'};
  }
  const id = typeof args.extension_id === 'string' ? args.extension_id.trim() : '';
  if (id && /^[A-Za-z0-9_.-]+$/.test(id)) {
    const candidate = `~/extensions/${id}`;
    const st = await statPath(candidate);
    if (st) return {path: String(st.path || candidate), source: 'extension_id', extensionId: id};
    // try absolute common location
    const alt = `/data/user/0/ai.antigem/files/home/extensions/${id}`;
    const st2 = await statPath(alt);
    if (st2) return {path: String(st2.path || alt), source: 'extension_id', extensionId: id};
    return {path: candidate, source: 'extension_id', extensionId: id, missing: true};
  }
  if (direct) return {path: direct, source: 'path', missing: true};
  throw new Error('extension_id o path es obligatorio / extension_id or path is required');
}

async function walkFiles(root, maxFiles, maxDepth) {
  const files = [];
  const dirs = [];
  const queue = [{path: root, depth: 0}];
  while (queue.length && files.length < maxFiles) {
    const cur = queue.shift();
    const entries = await listDir(cur.path);
    if (!entries) continue;
    for (const e of entries) {
      const p = String(e.path || join(cur.path, e.name || ''));
      const name = String(e.name || p.split('/').pop() || '');
      if (e.isDirectory) {
        if (name === '.git' || name === 'node_modules') continue;
        dirs.push(p);
        if (cur.depth + 1 <= maxDepth) queue.push({path: p, depth: cur.depth + 1});
      } else if (e.isFile) {
        files.push({path: p, name, size: Number(e.size || 0), modified: Number(e.modified || 0)});
        if (files.length >= maxFiles) break;
      }
    }
  }
  return {files, dirs};
}

const TEXT_EXT = /\.(js|mjs|cjs|ts|tsx|json|md|txt|html|css|svg|xml|yml|yaml)$/i;
function isTextFile(name) { return TEXT_EXT.test(String(name || '')); }

function lineForIndex(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === '\n') line++;
  return line;
}

function scanContent(content, filePath, findings, used) {
  const text = String(content || '');
  const lower = text.toLowerCase();
  const rel = filePath;

  const rules = [
    {code: 'EVAL', sev: 'high', re: /\beval\s*\(/g, es: 'Uso de eval().', en: 'Use of eval().'},
    {code: 'NEW_FUNCTION', sev: 'high', re: /\bnew\s+Function\s*\(/g, es: 'Uso de new Function().', en: 'Use of new Function().'},
    {code: 'FUNCTION_CTOR', sev: 'high', re: /\bFunction\s*\(/g, es: 'Posible constructor Function().', en: 'Possible Function() constructor.'},
    {code: 'DYNAMIC_IMPORT', sev: 'medium', re: /\bimport\s*\(\s*[^)]/g, es: 'import() dinámico.', en: 'Dynamic import().'},
    {code: 'INNER_HTML', sev: 'medium', re: /\.innerHTML\s*=|\bouterHTML\s*=/g, es: 'Asignación a innerHTML/outerHTML (riesgo XSS si entra dato externo).', en: 'innerHTML/outerHTML assignment (XSS risk if external data flows in).'},
    {code: 'DOCUMENT_WRITE', sev: 'medium', re: /\bdocument\.write\s*\(/g, es: 'Uso de document.write().', en: 'Use of document.write().'},
    {code: 'COOKIE_ACCESS', sev: 'medium', re: /\bdocument\.cookie\b|chrome\.cookies\b/g, es: 'Acceso a cookies.', en: 'Cookie access.'},
    {code: 'DEBUGGER_API', sev: 'high', re: /\bchrome\.debugger\b/g, es: 'Uso de chrome.debugger (alto privilegio).', en: 'Use of chrome.debugger (high privilege).'},
    {code: 'SCRIPTING_API', sev: 'medium', re: /\bchrome\.scripting\b/g, es: 'Uso de chrome.scripting.', en: 'Use of chrome.scripting.'},
    {code: 'TABS_API', sev: 'low', re: /\bchrome\.tabs\b/g, es: 'Uso de chrome.tabs.', en: 'Use of chrome.tabs.'},
    {code: 'DOWNLOADS_API', sev: 'medium', re: /\bchrome\.downloads\b/g, es: 'Uso de chrome.downloads.', en: 'Use of chrome.downloads.'},
    {code: 'ALARMS_API', sev: 'low', re: /\bchrome\.alarms\b/g, es: 'Uso de chrome.alarms.', en: 'Use of chrome.alarms.'},
  ];

  for (const rule of rules) {
    rule.re.lastIndex = 0;
    const m = rule.re.exec(text);
    if (m) {
      addFinding(findings, rule.sev, rule.code, rule.es, rule.en, rel, `L${lineForIndex(text, m.index)}: ${m[0]}`);
    }
  }

  // Network
  const netRes = [
    {re: /\bfetch\s*\(/g, code: 'NET_FETCH', es: 'Llamada fetch().', en: 'fetch() call.'},
    {re: /\bXMLHttpRequest\b/g, code: 'NET_XHR', es: 'Uso de XMLHttpRequest.', en: 'XMLHttpRequest usage.'},
    {re: /\bWebSocket\s*\(/g, code: 'NET_WS', es: 'Uso de WebSocket.', en: 'WebSocket usage.'},
    {re: /\bnavigator\.sendBeacon\s*\(/g, code: 'NET_BEACON', es: 'Uso de sendBeacon().', en: 'sendBeacon() usage.'},
  ];
  for (const nr of netRes) {
    nr.re.lastIndex = 0;
    let m;
    while ((m = nr.re.exec(text)) !== null) {
      addFinding(findings, 'medium', nr.code, nr.es, nr.en, rel, `L${lineForIndex(text, m.index)}: ${m[0]}`);
      break; // one per type per file
    }
  }
  // literal URLs
  const urlRe = /https?:\/\/[^\s"'`)<>{}]+/g;
  let um; let urlCount = 0; const seenHosts = new Set();
  while ((um = urlRe.exec(text)) !== null && urlCount < 5) {
    urlCount++;
    try { seenHosts.add(new URL(um[0]).host); } catch (_) { seenHosts.add(um[0].slice(0, 60)); }
  }
  if (seenHosts.size) {
    addFinding(findings, 'info', 'NET_URL_LITERAL', `URL(s) literales encontradas (${[...seenHosts].slice(0,4).join(', ')}).`, `Literal URL(s) found (${[...seenHosts].slice(0,4).join(', ')}).`, rel, [...seenHosts].slice(0,3).join(', '));
  }

  // Sensitive paths / secrets patterns
  const sens = [
    {re: /\/sdcard\/|\/storage\/emulated\//g, code: 'PATH_SDCARD', sev: 'low', es: 'Referencia a /sdcard (puede ser esperado).', en: 'Reference to /sdcard (may be expected).'},
    {re: /\/data\/data\/|\/proc\/|\/sys\//g, code: 'PATH_SYSTEM', sev: 'low', es: 'Referencia a ruta sensible del sistema (puede ser esperado en plugins de monitorización).', en: 'Reference to sensitive system path (may be expected for monitoring plugins).'},
    {re: /~\/\.antigem|~\/extensions\/|extension-projects/g, code: 'PATH_ANTIGEM', sev: 'low', es: 'Referencia a rutas internas de AntiGem.', en: 'Reference to AntiGem internal paths.'},
    {re: /(api[_-]?key|secret|password|token)\s*[:=]\s*["'`][^"'`\n]{6,}/ig, code: 'SECRET_LITERAL', sev: 'high', es: 'Posible secreto/token hardcodeado.', en: 'Possible hardcoded secret/token.'},
  ];
  for (const sr of sens) {
    sr.re.lastIndex = 0;
    const m = sr.re.exec(text);
    if (m) addFinding(findings, sr.sev, sr.code, sr.es, sr.en, rel, `L${lineForIndex(text, m.index)}: ${m[0].slice(0, 120)}`);
  }

  // Obfuscation signals
  const longLine = text.split(/\n/).find(l => l.length > 4000);
  if (longLine) addFinding(findings, 'medium', 'OBF_LONG_LINE', 'Línea muy larga (>4000 chars), posible minificado/ofuscación.', 'Very long line (>4000 chars), possible minification/obfuscation.', rel, `len=${longLine.length}`);
  const hexEsc = (text.match(/\\x[0-9a-fA-F]{2}/g) || []).length;
  if (hexEsc > 40) addFinding(findings, 'medium', 'OBF_HEX_ESCAPES', `Muchas secuencias \\xNN (${hexEsc}).`, `Many \\xNN escapes (${hexEsc}).`, rel, `count=${hexEsc}`);
  const b64 = (text.match(/[A-Za-z0-9+/=]{120,}/g) || []).length;
  if (b64 > 3) addFinding(findings, 'low', 'OBF_BASE64_BLOB', `Blobs base64 largos detectados (${b64}).`, `Long base64 blobs detected (${b64}).`, rel, `count=${b64}`);

  // Declared permissions vs usage hints
  if (/\bchrome\.storage\b/.test(text)) used.storage = true;
  if (/\bchrome\.antigem\b/.test(text)) used.antigemFiles = true;
  if (/\bchrome\.scripting\b/.test(text)) used.scripting = true;
  if (/\bchrome\.debugger\b/.test(text)) used.debugger = true;
  if (/\bchrome\.downloads\b/.test(text)) used.downloads = true;
  if (/\bchrome\.alarms\b/.test(text)) used.alarms = true;
  if (/\bchrome\.cookies\b/.test(text)) used.cookies = true;
  if (/\bchrome\.tabs\b/.test(text)) used.tabs = true;
  if (/\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(/.test(text)) used.network = true;
}

function parseManifest(text, findings, manifestPath) {
  let m;
  try { m = JSON.parse(String(text || '')); } catch (e) {
    addFinding(findings, 'high', 'MANIFEST_JSON_INVALID', `manifest.json inválido: ${e.message}`, `Invalid manifest.json: ${e.message}`, manifestPath, '');
    return null;
  }
  if (!m || typeof m !== 'object' || Array.isArray(m)) {
    addFinding(findings, 'high', 'MANIFEST_NOT_OBJECT', 'manifest.json debe ser un objeto.', 'manifest.json must be an object.', manifestPath, '');
    return null;
  }
  const perms = Array.isArray(m.permissions) ? m.permissions.filter(x => typeof x === 'string') : [];
  const tools = Array.isArray(m.mcp_tools) ? m.mcp_tools : [];
  if (m.manifest_version !== 3) addFinding(findings, 'medium', 'MANIFEST_MV', `manifest_version=${m.manifest_version} (se espera 3).`, `manifest_version=${m.manifest_version} (expected 3).`, manifestPath, '');
  if (typeof m.id !== 'string' || !m.id.trim()) addFinding(findings, 'medium', 'MANIFEST_ID', 'Falta id.', 'Missing id.', manifestPath, '');
  if (typeof m.version !== 'string') addFinding(findings, 'medium', 'MANIFEST_VERSION', 'Falta version.', 'Missing version.', manifestPath, '');
  if (!tools.length && !String(m.background?.service_worker || '').trim()) addFinding(findings, 'info', 'MANIFEST_NO_TOOLS', 'Sin mcp_tools ni service_worker declarado.', 'No mcp_tools or service_worker declared.', manifestPath, '');
  // dangerous permission declarations
  const dangerous = {debugger:'high', scripting:'medium', downloads:'medium', cookies:'medium', tabs:'low', '<all_urls>':'high', 'http://*/*':'high', 'https://*/*':'high', 'webRequest':'high', 'webRequestBlocking':'high'};
  for (const p of perms) {
    if (dangerous[p]) addFinding(findings, dangerous[p], 'PERM_DECLARED', `Permiso declarado: ${p}.`, `Declared permission: ${p}.`, manifestPath, p);
  }
  return {raw: m, permissions: perms, tools};
}

function comparePermissions(manifestInfo, used, findings, manifestPath) {
  if (!manifestInfo) return;
  const declared = new Set(manifestInfo.permissions);
  // network used but not obvious? (no antigem permission named 'network', but we flag usage)
  if (used.network) addFinding(findings, 'medium', 'NET_USAGE', 'El código usa APIs de red (fetch/XHR/WebSocket). Verifica que sea esperado y declarado/documentado.', 'Code uses network APIs (fetch/XHR/WebSocket). Verify this is expected and declared/documented.', manifestPath, '');
  const map = {
    storage: 'storage',
    antigemFiles: 'antigemFiles',
    scripting: 'scripting',
    debugger: 'debugger',
    downloads: 'downloads',
    alarms: 'alarms',
    cookies: 'cookies',
    tabs: 'tabs'
  };
  for (const [usedKey, permName] of Object.entries(map)) {
    if (used[usedKey] && !declared.has(permName)) {
      addFinding(findings, 'high', 'PERM_MISSING', `Usa ${permName} en código pero no está declarado en manifest.permissions.`, `Uses ${permName} in code but it is not declared in manifest.permissions.`, manifestPath, permName);
    }
    if (!used[usedKey] && declared.has(permName)) {
      addFinding(findings, 'low', 'PERM_UNUSED', `Permiso declarado pero no detectado en código: ${permName} (puede ser falso negativo).`, `Permission declared but not detected in code: ${permName} (may be false negative).`, manifestPath, permName);
    }
  }
}

async function ppAudit(args) {
  const language = langOf(args);
  const maxFiles = clamp(args.max_files, 1, 500, 120);
  const maxFileBytes = clamp(args.max_file_bytes, 1024, 2097152, 262144);
  const resolved = await resolvePluginPath(args || {});
  const root = resolved.path;
  const findings = [];
  const used = {storage:false, antigemFiles:false, scripting:false, debugger:false, downloads:false, alarms:false, cookies:false, tabs:false, network:false};

  const rootStat = await statPath(root);
  if (!rootStat) {
    addFinding(findings, 'high', 'PATH_NOT_FOUND', `No se encontró la ruta: ${root}`, `Path not found: ${root}`, root, '');
    const audit = {auditId: makeId('audit'), ts: now(), root, resolved, ok: false, findings, summary: {filesScanned:0, bytesScanned:0, counts:countFindings(findings)}};
    await save(LAST_AUDIT_KEY, audit.auditId); await pushList(AUDITS_KEY, audit, MAX_STORE);
    return {ok:false, summary: txt(language,'Ruta no encontrada.','Path not found.'), audit};
  }

  const {files} = await walkFiles(root, maxFiles, 6);
  let bytesScanned = 0;
  let manifestInfo = null;
  let manifestPath = '';

  // manifest first
  const manifestFile = files.find(f => f.name === 'manifest.json' && normalizePath(f.path) === normalizePath(join(root, 'manifest.json'))) || files.find(f => f.name === 'manifest.json');
  if (manifestFile) {
    manifestPath = manifestFile.path;
    const text = await readText(manifestFile.path);
    if (text != null) { bytesScanned += text.length; manifestInfo = parseManifest(text, findings, manifestFile.path); }
  } else {
    addFinding(findings, 'medium', 'MANIFEST_MISSING', 'No se encontró manifest.json en la raíz.', 'manifest.json not found at root.', root, '');
  }

  for (const f of files) {
    if (!isTextFile(f.name)) continue;
    if (f.size > maxFileBytes) { addFinding(findings, 'low', 'FILE_SKIPPED_LARGE', `Archivo omitido por tamaño (${bytesFmt(f.size)}).`, `File skipped due to size (${bytesFmt(f.size)}).`, f.path, ''); continue; }
    const content = await readText(f.path);
    if (content == null) continue;
    bytesScanned += content.length;
    if (f.name === 'manifest.json') continue; // already parsed
    scanContent(content, f.path, findings, used);
  }

  comparePermissions(manifestInfo, used, findings, manifestPath || join(root,'manifest.json'));

  const counts = countFindings(findings);
  const audit = {
    auditId: makeId('audit'),
    ts: now(),
    root,
    resolved,
    manifest: manifestInfo ? {id: manifestInfo.raw.id || null, name: manifestInfo.raw.name || null, version: manifestInfo.raw.version || null, permissions: manifestInfo.permissions, toolCount: manifestInfo.tools.length} : null,
    summary: {filesFound: files.length, filesScanned: files.filter(f=>isTextFile(f.name)).length, bytesScanned, counts},
    findings
  };
  await save(LAST_AUDIT_KEY, audit.auditId); await pushList(AUDITS_KEY, audit, MAX_STORE);
  return {
    ok: counts.high === 0,
    summary: txt(language,
      `Auditoría ${audit.auditId}: ${counts.high} high, ${counts.medium} medium, ${counts.low} low, ${counts.info} info.`,
      `Audit ${audit.auditId}: ${counts.high} high, ${counts.medium} medium, ${counts.low} low, ${counts.info} info.`),
    audit
  };
}

function countFindings(findings) {
  const c = {high:0, medium:0, low:0, info:0};
  for (const f of findings) if (c[f.severity] != null) c[f.severity]++; else c.info++;
  return c;
}

async function readProcText(path) { try { return String(await chrome.antigem.readFile({path, encoding: 'utf8'})); } catch (_) { return null; } }

function parseTotalCpuTicks(text) {
  const line = String(text || '').split(/\n/).find(l => /^cpu\s/.test(l));
  if (!line) return null;
  const parts = line.trim().split(/\s+/).slice(1).map(n => Number(n));
  if (!parts.length || parts.some(n => !Number.isFinite(n))) return null;
  const total = parts.reduce((a, b) => a + b, 0);
  const idle = (parts[3] || 0) + (parts[4] || 0);
  return {total, idle};
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function parseProcStat(text) {
  const raw = String(text || '').trim();
  const m = /^(\d+)\s+\((.*)\)\s+([A-Z])\s+(.*)$/.exec(raw);
  if (!m) return null;
  const rest = m[4].trim().split(/\s+/);
  const utime = Number(rest[10]); const stime = Number(rest[11]);
  return {pid: Number(m[1]), comm: m[2], state: m[3], ppid: Number(rest[0]), utime: Number.isFinite(utime)?utime:null, stime: Number.isFinite(stime)?stime:null};
}
function parseMeminfoStatus(text) {
  const out = {};
  for (const line of String(text || '').split(/\n/)) { const i=line.indexOf(':'); if(i<0) continue; out[line.slice(0,i).trim()]=line.slice(i+1).trim(); }
  const rss = /(\d+)\s*kB/i.exec(out.VmRSS || ''); const vm = /(\d+)\s*kB/i.exec(out.VmSize || '');
  return {name: out.Name || null, rssBytes: rss ? Number(rss[1])*1024 : null, vmBytes: vm ? Number(vm[1])*1024 : null, threads: Number(out.Threads||0)||null};
}
async function readProcProcess(pid) {
  const pidNum = Number(pid); if (!Number.isInteger(pidNum) || pidNum <= 0) return null;
  const base = `/proc/${pidNum}`;
  const [statusText, cmdText, statText] = await Promise.all([readProcText(`${base}/status`), readProcText(`${base}/cmdline`), readProcText(`${base}/stat`)]);
  if (!statusText && !cmdText && !statText) return null;
  const st = parseMeminfoStatus(statusText || ''); const ps = parseProcStat(statText || '');
  const cmdline = String(cmdText || '').replace(/\0/g,' ').trim();
  return {pid: pidNum, name: st.name || ps?.comm || null, cmdline: cmdline || st.name || ps?.comm || '', state: ps?.state || null, ppid: ps?.ppid ?? null, rssBytes: st.rssBytes, vmBytes: st.vmBytes, threads: st.threads, utime: ps?.utime ?? null, stime: ps?.stime ?? null};
}
function totalTicks(p) { return (p && Number.isFinite(p.utime) && Number.isFinite(p.stime)) ? p.utime + p.stime : null; }
function matchPattern(hay, pat) { const p = String(pat||'').trim().toLowerCase(); if (!p) return true; return String(hay||'').toLowerCase().includes(p); }

async function sampleCpu(processes, sampleMs) {
  const ms = clamp(sampleMs, 100, 5000, 1000);
  const list = Array.isArray(processes) ? processes : [];
  const before = new Map(list.map(p => [p.pid, totalTicks(p)]));
  const beforeTotal = parseTotalCpuTicks(await readProcText('/proc/stat'));
  await sleep(ms);
  const afterProcs = [];
  for (const p of list) { const a = await readProcProcess(p.pid); if (a) afterProcs.push(a); }
  const afterTotal = parseTotalCpuTicks(await readProcText('/proc/stat'));
  const totalDelta = (beforeTotal && afterTotal) ? (afterTotal.total - beforeTotal.total) : null;
  return {sampleMs: ms, totalCpuTicksDelta: totalDelta, processes: afterProcs.map(a => {
    const bt = before.get(a.pid); const at = totalTicks(a);
    let cpuPct = null;
    if (Number.isFinite(bt) && Number.isFinite(at) && Number.isFinite(totalDelta) && totalDelta > 0) cpuPct = +(Math.max(0, at-bt) * 100 / totalDelta).toFixed(2);
    return {...a, rssMiB: a.rssBytes != null ? +(a.rssBytes/1048576).toFixed(2) : null, vmMiB: a.vmBytes != null ? +(a.vmBytes/1048576).toFixed(2) : null, cpuPct, cpuDeltaTicks: (Number.isFinite(bt)&&Number.isFinite(at)) ? Math.max(0, at-bt) : null, cpuSampleMs: ms};
  })};
}

async function ppProfile(args) {
  const language = langOf(args);
  const resolved = await resolvePluginPath(args || {});
  const root = resolved.path;
  const findings = [];
  const rootStat = await statPath(root);
  if (!rootStat) addFinding(findings,'high','PATH_NOT_FOUND',`No se encontró la ruta: ${root}`,`Path not found: ${root}`,root,'');

  let files = []; let dirs = [];
  if (rootStat) ({files, dirs} = await walkFiles(root, 500, 8));
  const totalBytes = files.reduce((s,f)=>s + (Number(f.size)||0), 0);
  const largest = [...files].sort((a,b)=>b.size-a.size).slice(0,10).map(f=>({path:f.path,size:f.size,sizeHuman:bytesFmt(f.size)}));
  const byExt = {};
  for (const f of files) { const ext = (f.name.includes('.') ? f.name.split('.').pop() : '(none)').toLowerCase(); if(!byExt[ext]) byExt[ext]={ext,files:0,bytes:0}; byExt[ext].files++; byExt[ext].bytes += Number(f.size)||0; }
  const extSummary = Object.values(byExt).sort((a,b)=>b.bytes-a.bytes).slice(0,10).map(e=>({...e,bytesHuman:bytesFmt(e.bytes)}));

  // manifest summary
  let manifest = null;
  const mPath = join(root,'manifest.json');
  const mText = await readText(mPath);
  if (mText) { try { const m=JSON.parse(mText); manifest = {id:m.id||null,name:m.name||null,version:m.version||null,permissions:Array.isArray(m.permissions)?m.permissions:[],toolCount:Array.isArray(m.mcp_tools)?m.mcp_tools.length:0}; } catch(_){} }

  // process sampling
  const requestedPids = Array.isArray(args.pids) ? args.pids.map(Number).filter(n=>Number.isInteger(n)&&n>0) : [];
  let processes = [];
  for (const pid of requestedPids) { const p = await readProcProcess(pid); if (p && matchPattern(`${p.name} ${p.cmdline}`, args.pattern)) processes.push(p); }
  // if pattern but no pids, we can't safely enumerate all /proc on Android; report note
  const notes = [];
  if (!requestedPids.length && args.pattern) notes.push('pattern provided but pid enumeration is not performed for safety; pass pids explicitly');
  if (!requestedPids.length) notes.push('no pids provided; CPU/RSS sampling skipped (disk footprint only)');
  let sample = {enabled:false, sampleMs:0, totalCpuTicksDelta:null};
  if (processes.length && args.sample_cpu !== false) {
    const sampled = await sampleCpu(processes, args.sample_ms == null ? 1000 : args.sample_ms);
    sample = {enabled:true, sampleMs: sampled.sampleMs, totalCpuTicksDelta: sampled.totalCpuTicksDelta};
    processes = sampled.processes;
    if (sample.totalCpuTicksDelta == null) notes.push('cpu delta unavailable (/proc/stat unreadable)');
  } else if (processes.length) {
    processes = processes.map(p=>({...p, rssMiB:p.rssBytes!=null?+(p.rssBytes/1048576).toFixed(2):null, cpuPct:null}));
  }

  const profile = {
    profileId: makeId('prof'), ts: now(), root, resolved, manifest,
    footprint: {files: files.length, dirs: dirs.length, totalBytes, totalHuman: bytesFmt(totalBytes), largest, byExtension: extSummary},
    processCount: processes.length, sample, processes, notes, findings
  };
  await save(LAST_PROFILE_KEY, profile.profileId); await pushList(PROFILES_KEY, profile, MAX_STORE);
  return {
    ok: findings.filter(f=>f.severity==='high').length===0,
    summary: txt(language,
      `Perfil ${profile.profileId}: ${files.length} archivos, ${bytesFmt(totalBytes)} en disco${processes.length?`, ${processes.length} proceso(s) muestreados`:''}.`,
      `Profile ${profile.profileId}: ${files.length} files, ${bytesFmt(totalBytes)} on disk${processes.length?`, ${processes.length} process(es) sampled`:''}.`),
    profile
  };
}

function renderReport(audit, profile, language) {
  const L = (es,en)=>txt(language,es,en);
  const lines = [];
  lines.push(`# ${L('Informe de Plugin Profiler','Plugin Profiler Report')}`);
  lines.push('');
  lines.push(`- ${L('Generado','Generated')}: ${new Date().toISOString()}`);
  if (audit) {
    lines.push(`- ${L('Auditoría','Audit')}: \`${audit.auditId}\``);
    lines.push(`- ${L('Ruta','Path')}: \`${audit.root}\``);
    if (audit.manifest) lines.push(`- ${L('Plugin','Plugin')}: ${audit.manifest.name || ''} (${audit.manifest.id||'?'}) v${audit.manifest.version||'?'}`);
  }
  if (profile) {
    lines.push(`- ${L('Perfil','Profile')}: \`${profile.profileId}\``);
    if (!audit) lines.push(`- ${L('Ruta','Path')}: \`${profile.root}\``);
  }
  lines.push('');

  if (audit) {
    lines.push(`## ${L('Resumen de auditoría','Audit summary')}`);
    lines.push('');
    const c = audit.summary.counts || {};
    lines.push(`- ${L('Archivos encontrados/escaneados','Files found/scanned')}: ${audit.summary.filesFound}/${audit.summary.filesScanned}`);
    lines.push(`- ${L('Bytes escaneados','Bytes scanned')}: ${bytesFmt(audit.summary.bytesScanned)}`);
    lines.push(`- ${L('Hallazgos','Findings')}: high=${c.high||0}, medium=${c.medium||0}, low=${c.low||0}, info=${c.info||0}`);
    if (audit.manifest) {
      lines.push(`- ${L('Permisos declarados','Declared permissions')}: ${(audit.manifest.permissions||[]).join(', ') || '(none)'}`);
      lines.push(`- ${L('Herramientas MCP','MCP tools')}: ${audit.manifest.toolCount}`);
    }
    lines.push('');
    lines.push(`## ${L('Hallazgos','Findings')}`);
    lines.push('');
    if (!audit.findings.length) {
      lines.push(L('Sin hallazgos.','No findings.'));
    } else {
      lines.push(`| ${L('Severidad','Severity')} | ${L('Código','Code')} | ${L('Ruta','Path')} | ${L('Mensaje','Message')} | ${L('Evidencia','Evidence')} |`);
      lines.push('|---|---|---|---|---|');
      for (const f of audit.findings.slice(0,200)) {
        const msg = (language === 'en' ? f.message : (language === 'es' ? f.message_es : `${f.message_es} / ${f.message}`)).replace(/\|/g,'\\|').replace(/\n/g,' ');
        lines.push(`| ${f.severity} | ${f.code} | \`${String(f.path||'').replace(/\|/g,'\\|')}\` | ${msg} | \`${String(f.evidence||'').replace(/\|/g,'\\|').replace(/`/g,'')}\` |`);
      }
    }
    lines.push('');
  }

  if (profile) {
    lines.push(`## ${L('Perfil / huella','Profile / footprint')}`);
    lines.push('');
    lines.push(`- ${L('Archivos/carpetas','Files/dirs')}: ${profile.footprint.files}/${profile.footprint.dirs}`);
    lines.push(`- ${L('Tamaño total','Total size')}: ${profile.footprint.totalHuman} (${profile.footprint.totalBytes} B)`);
    if (profile.manifest) lines.push(`- ${L('Permisos declarados','Declared permissions')}: ${(profile.manifest.permissions||[]).join(', ') || '(none)'}`);
    lines.push('');
    if (profile.footprint.largest && profile.footprint.largest.length) {
      lines.push(`### ${L('Archivos más grandes','Largest files')}`);
      lines.push('');
      for (const f of profile.footprint.largest) lines.push(`- ${f.sizeHuman} — \`${f.path}\``);
      lines.push('');
    }
    if (profile.processCount) {
      lines.push(`### ${L('Procesos muestreados','Sampled processes')}`);
      lines.push('');
      lines.push(`| PID | ${L('Nombre','Name')} | RSS (MiB) | CPU % delta | ${L('Hilos','Threads')} | ${L('Cmdline','Cmdline')} |`);
      lines.push('|---:|---|---:|---:|---:|---|');
      for (const p of profile.processes) {
        lines.push(`| ${p.pid} | ${String(p.name||'').replace(/\|/g,' ')} | ${p.rssMiB ?? ''} | ${p.cpuPct ?? ''} | ${p.threads ?? ''} | \`${String(p.cmdline||'').slice(0,120).replace(/\|/g,' ').replace(/`/g,'')}\` |`);
      }
      lines.push('');
      lines.push(`- ${L('Muestreo','Sampling')}: enabled=${profile.sample.enabled}, sampleMs=${profile.sample.sampleMs}, totalCpuTicksDelta=${profile.sample.totalCpuTicksDelta ?? 'null'}`);
      lines.push('');
    }
    if (profile.notes && profile.notes.length) {
      lines.push(`### ${L('Notas','Notes')}`);
      lines.push('');
      for (const n of profile.notes) lines.push(`- ${n}`);
      lines.push('');
    }
  }

  lines.push(`## ${L('Limitaciones','Limitations')}`);
  lines.push('');
  lines.push(L('- Auditoría estática (heurística): puede haber falsos positivos/negativos; no ejecuta el plugin.', '- Static (heuristic) audit: false positives/negatives are possible; it does not execute the plugin.'));
  lines.push(L('- El muestreo de CPU usa /proc; en algunos dispositivos /proc/stat puede no ser legible.', '- CPU sampling uses /proc; on some devices /proc/stat may not be readable.'));
  lines.push(L('- No se realiza enumeración global de /proc por seguridad; pasa PIDs explícitos para perfilar procesos.', '- No global /proc enumeration is performed for safety; pass explicit PIDs to profile processes.'));
  lines.push('');
  return lines.join('\n');
}

async function ppReport(args) {
  const language = langOf(args);
  const includeProfile = args.include_profile !== false;
  const audits = await load(AUDITS_KEY, []);
  const profiles = await load(PROFILES_KEY, []);
  const auditId = typeof args.audit === 'string' && args.audit ? args.audit : await load(LAST_AUDIT_KEY, null);
  const profileId = typeof args.profile === 'string' && args.profile ? args.profile : await load(LAST_PROFILE_KEY, null);
  const audit = auditId ? (audits.find(a => a.auditId === auditId) || null) : (audits[0] || null);
  const profile = includeProfile ? (profileId ? (profiles.find(p => p.profileId === profileId) || null) : (profiles[0] || null)) : null;
  if (!audit && !profile) throw new Error('No hay auditoría/perfil previo / No previous audit/profile found');

  const markdown = renderReport(audit, profile, language);
  let saved = null;
  const dryRun = args.dry_run !== false;
  const out = typeof args.output === 'string' ? args.output.trim() : '';
  if (out) {
    if (!/^~\//.test(out) && !/^\/sdcard\//.test(out)) throw new Error('output debe estar bajo ~/ o /sdcard/ / output must be under ~/ or /sdcard/');
    if (!/\.md$/i.test(out)) throw new Error('output debe terminar en .md / output must end with .md');
    if (!dryRun) {
      await chrome.antigem.writeFile({path: out, data: markdown, encoding: 'utf8'});
      saved = {path: out, bytes: markdown.length};
    } else {
      saved = {path: out, bytes: markdown.length, dryRun: true};
    }
  }
  return {ok: true, summary: txt(language, 'Informe generado.', 'Report generated.'), markdown, saved, auditId: audit?.auditId || null, profileId: profile?.profileId || null};
}

const TOOLS = {pp_audit: ppAudit, pp_profile: ppProfile, pp_report: ppReport};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mcp_call') return;
  const {name, args, callId} = msg;
  const fn = TOOLS[name];
  const done = (payload) => { try { sendResponse({type:'mcp_result', callId, ...payload}); } catch(_) {} };
  if (!fn) { done({ok:false, error:`Unknown tool: ${String(name)}`}); return true; }
  Promise.resolve().then(() => fn(args || {})).then(result => done({ok:true, result})).catch(error => done({ok:false, error:String(error && error.message ? error.message : error)}));
  return true;
});
