'use strict';

// Handoff MCP - genera manifiestos y comandos seguros (rsync/ssh/tar) para migrar sesiones.
// No ejecuta comandos remotos ni transfiere datos por sí mismo.

const SESSIONS_KEY = 'ho.sessions';
const MAX_SESSIONS = 60;
const DEFAULT_EXCLUDES = ['.git/', 'node_modules/', 'dist/', 'build/', '.gradle/', '.idea/', '.cache/', '__pycache__/', '*.tmp', '*.log'];

function now() { return Date.now(); }
function makeId(p) { return `${p}_${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
function langOf(a){ return ['es','en','both'].includes(a&&a.language)?a.language:'both'; }
function txt(l,es,en){ if(l==='es') return es; if(l==='en') return en; return `${es} / ${en}`; }
function clamp(n,min,max,fb){ const v=Number(n); return Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):fb; }
function normPath(p){ return String(p||'').trim().replace(/\/+$/,''); }
function isAllowedLocal(p){ const v=normPath(p); return v.startsWith('~/') || v.startsWith('/sdcard/'); }
function err(es,en){ const e=new Error(`${es} / ${en}`); return e; }
function q(v){ return "'" + String(v).replace(/'/g, "'\\''") + "'"; }

async function load(key, fb){ const v=await chrome.storage.local.get(key); return Object.prototype.hasOwnProperty.call(v,key)?v[key]:fb; }
async function save(key, val){ await chrome.storage.local.set({[key]:val}); }
async function pushSession(s){ const list=await load(SESSIONS_KEY,[]); list.unshift(s); if(list.length>MAX_SESSIONS) list.length=MAX_SESSIONS; await save(SESSIONS_KEY,list); }

async function statPath(path){ try { return await chrome.antigem.stat({path}); } catch(_) { return null; } }
async function listDir(path){ try { return await chrome.antigem.listFiles({path, limit: 2000}); } catch(_) { return null; } }
async function readText(path){ try { return String(await chrome.antigem.readFile({path, encoding:'utf8'})); } catch(_) { return null; } }
async function writeText(path, data){ await chrome.antigem.writeFile({path, data, encoding:'utf8'}); }

function validateRemote(remote) {
  const r = remote && typeof remote === 'object' ? remote : {};
  const host = String(r.host||'').trim();
  const user = String(r.user||'').trim();
  const path = String(r.path||'').trim();
  const keyPath = normPath(r.key_path||'');
  const port = r.port == null ? 22 : clamp(r.port, 1, 65535, 22);
  const name = String(r.name||'').trim().slice(0,60);
  if (!host || !/^[A-Za-z0-9._-]+$/.test(host)) throw err('host remoto inválido','Invalid remote host');
  if (!user || !/^[A-Za-z0-9._-]+$/.test(user)) throw err('user remoto inválido','Invalid remote user');
  if (!path || !/^[/~][A-Za-z0-9._~\/-]*$/.test(path)) throw err('ruta remota inválida (usa ruta absoluta segura)','Invalid remote path (use a safe absolute path)');
  if (keyPath && !isAllowedLocal(keyPath)) throw err('key_path debe estar bajo ~/ o /sdcard/','key_path must be under ~/ or /sdcard/');
  return {host,user,port,path, key_path:keyPath||null, name: name||`${user}@${host}`};
}

function safeName(label) {
  const s = String(label||'handoff').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);
  return s || 'handoff';
}

async function walkFiles(root, maxFiles, maxDepth) {
  const files = [];
  const queue = [{path: root, depth:0}];
  while (queue.length && files.length < maxFiles) {
    const cur = queue.shift();
    const entries = await listDir(cur.path);
    if (!entries) continue;
    for (const e of entries) {
      const p = String(e.path || join(cur.path, e.name||''));
      const name = String(e.name || p.split('/').pop() || '');
      if (e.isDirectory) {
        if (['.git','node_modules','dist','build','.gradle','.cache','__pycache__'].includes(name)) continue;
        if (cur.depth + 1 <= maxDepth) queue.push({path:p, depth:cur.depth+1});
      } else if (e.isFile) {
        files.push({path:p, name, size:Number(e.size||0), modified:Number(e.modified||0)});
        if (files.length >= maxFiles) break;
      }
    }
  }
  return files;
}
function join(base, rel){ const clean=String(rel||'').replace(/^\/+/,''); return clean?`${String(base).replace(/\/+$/,'')}/${clean}`:String(base).replace(/\/+$/,''); }

function buildRsync({src, dest, keyPath, port, excludes, deleteFlag, dryRun}) {
  const parts = ['rsync', '-avh', '--progress'];
  if (dryRun) parts.push('--dry-run');
  if (deleteFlag) parts.push('--delete');
  for (const ex of (excludes||[])) parts.push(`--exclude=${q(ex)}`);
  const ssh = ['ssh', '-p', String(port||22), '-o', 'StrictHostKeyChecking=accept-new'];
  if (keyPath) ssh.push('-i', keyPath);
  parts.push('-e', q(ssh.join(' ')));
  parts.push(q(src));
  parts.push(q(dest));
  return parts.join(' ');
}
function buildScp({src, dest, keyPath, port, recursive, dryRun}) {
  // scp has no dry-run; we emit an echo preview when dryRun
  const base = ['scp', '-P', String(port||22), '-o', 'StrictHostKeyChecking=accept-new'];
  if (recursive) base.push('-r');
  if (keyPath) base.push('-i', q(keyPath));
  base.push(q(src), q(dest));
  const cmd = base.join(' ');
  return dryRun ? `echo ${q('[dry-run] would run: ' + cmd)}` : cmd;
}

async function hoPack(args) {
  const language = langOf(args);
  const projectPath = normPath(args.project_path);
  if (!isAllowedLocal(projectPath)) throw err('project_path debe estar bajo ~/ o /sdcard/','project_path must be under ~/ or /sdcard/');
  const st = await statPath(projectPath);
  if (!st || !st.isDirectory) throw err('project_path no existe o no es carpeta','project_path not found or not a directory');

  const label = safeName(args.label || projectPath.split('/').pop() || 'handoff');
  const sessionId = makeId('ho');
  const outDir = normPath(args.output_dir || '~/handoffs');
  if (!isAllowedLocal(outDir)) throw err('output_dir inválido','Invalid output_dir');
  const excludes = [...new Set([...DEFAULT_EXCLUDES, ...(Array.isArray(args.exclude)?args.exclude.map(String):[])])].slice(0,60);
  const files = await walkFiles(projectPath, 400, 8);
  const totalBytes = files.reduce((s,f)=>s+(Number(f.size)||0),0);
  const envKeys = args.include_env ? (Array.isArray(args.env_keys)?args.env_keys.map(String).slice(0,40):[]) : [];
  const pkgName = `${label}-${sessionId}.tar.gz`;
  const manifestName = `${label}-${sessionId}.manifest.json`;
  const manifest = {
    schema: 'antigem.handoff.v1',
    sessionId, label, createdAt: now(),
    projectPath, outputDir: outDir,
    package: {name: pkgName, path: `${outDir}/${pkgName}`},
    excludes,
    env: {included: !!args.include_env, keys: envKeys, note: 'Names only; values are never stored.'},
    stats: {files: files.length, totalBytes},
    files: files.slice(0,200).map(f=>({path:f.path,size:f.size,modified:f.modified}))
  };
  const tarParts = ['tar','-czf', q(`${outDir}/${pkgName}`), '-C', q(projectPath)];
  for (const ex of excludes) tarParts.push(`--exclude=${q(ex)}`);
  tarParts.push('.');
  const commands = [
    `mkdir -p ${q(outDir)}`,
    tarParts.join(' '),
    `ls -lh ${q(`${outDir}/${pkgName}`)}`
  ];
  const manifestText = JSON.stringify(manifest, null, 2) + '\n';
  let saved = null;
  const dryRun = args.dry_run !== false;
  if (!dryRun) {
    await chrome.antigem.makeDirectory({path: outDir, recursive: true});
    await writeText(`${outDir}/${manifestName}`, manifestText);
    saved = {manifestPath: `${outDir}/${manifestName}`};
  } else {
    saved = {manifestPath: `${outDir}/${manifestName}`, dryRun: true};
  }
  const session = {sessionId, kind:'pack', createdAt: manifest.createdAt, label, projectPath, outputDir: outDir, packagePath:`${outDir}/${pkgName}`, manifestPath:`${outDir}/${manifestName}`, stats: manifest.stats, excludes};
  await pushSession(session);
  return {
    ok: true,
    summary: txt(language,
      `Manifiesto de handoff listo (${files.length} archivos, ${totalBytes} bytes). ${dryRun?'Vista previa (no escrito).':'Manifiesto guardado.'}`,
      `Handoff manifest ready (${files.length} files, ${totalBytes} bytes). ${dryRun?'Preview (not written).':'Manifest saved.'}`),
    session,
    manifest,
    commands,
    saved
  };
}

async function hoSend(args) {
  const language = langOf(args);
  const remote = validateRemote(args.remote);
  const sessions = await load(SESSIONS_KEY, []);
  let localPath = normPath(args.local_path);
  let session = null;
  if (args.session) {
    session = sessions.find(s => s.sessionId === args.session) || null;
    if (!session) throw err('Sesión no encontrada','Session not found');
    if (!localPath) localPath = session.packagePath || session.projectPath;
  }
  if (!localPath) throw err('local_path o session es obligatorio','local_path or session is required');
  if (!isAllowedLocal(localPath)) throw err('local_path debe estar bajo ~/ o /sdcard/','local_path must be under ~/ or /sdcard/');
  const mode = args.mode === 'scp' ? 'scp' : 'rsync';
  const dryRun = args.dry_run !== false;
  const deleteFlag = args.delete === true;
  const dest = `${remote.user}@${remote.host}:${remote.path}`;
  const cmd = mode === 'rsync'
    ? buildRsync({src: localPath, dest, keyPath: remote.key_path, port: remote.port, excludes: [], deleteFlag, dryRun})
    : buildScp({src: localPath, dest, keyPath: remote.key_path, port: remote.port, recursive: true, dryRun});
  const record = {sessionId: makeId('ho-send'), kind:'send', createdAt: now(), localPath, remote, mode, command: cmd, dryRun, delete: deleteFlag, sourceSession: session?.sessionId || null};
  await pushSession(record);
  return {
    ok: true,
    summary: txt(language,
      `Comando de envío (${mode}) generado. ${dryRun?'Incluye dry-run.':''} No se ejecutó nada.`,
      `Send command (${mode}) generated. ${dryRun?'Includes dry-run.':''} Nothing was executed.`),
    command: cmd,
    record,
    safety: [txt(language,'Verifica host/ruta remota antes de ejecutar.','Verify remote host/path before running.'), txt(language,'Usa clave SSH; no pongas contraseñas en comandos.','Use SSH key auth; do not put passwords in commands.')]
  };
}

async function hoReceive(args) {
  const language = langOf(args);
  const remote = validateRemote(args.remote);
  const localPath = normPath(args.local_path);
  if (!isAllowedLocal(localPath)) throw err('local_path debe estar bajo ~/ o /sdcard/','local_path must be under ~/ or /sdcard/');
  const mode = args.mode === 'scp' ? 'scp' : 'rsync';
  const dryRun = args.dry_run !== false;
  const src = `${remote.user}@${remote.host}:${remote.path}`;
  const fetchCmd = mode === 'rsync'
    ? buildRsync({src, dest: localPath, keyPath: remote.key_path, port: remote.port, excludes: [], deleteFlag: false, dryRun})
    : buildScp({src, dest: localPath, keyPath: remote.key_path, port: remote.port, recursive: true, dryRun});
  const commands = [`mkdir -p ${q(localPath)}`, fetchCmd];
  if (args.unpack) {
    commands.push(`# Si recibiste un .tar.gz:`);
    commands.push(`tar -xzf ${q(localPath + '/<package>.tar.gz')} -C ${q(localPath)}`);
  }
  const record = {sessionId: makeId('ho-recv'), kind:'receive', createdAt: now(), localPath, remote, mode, commands, dryRun, unpack: !!args.unpack};
  await pushSession(record);
  return {
    ok: true,
    summary: txt(language,'Comando de recepción generado. No se ejecutó nada.','Receive command generated. Nothing was executed.'),
    commands,
    record
  };
}

async function hoList(args) {
  const language = langOf(args);
  const limit = clamp(args.limit, 1, 100, 20);
  const sessions = (await load(SESSIONS_KEY, [])).slice(0, limit);
  return {ok:true, count:sessions.length, summary: txt(language, `${sessions.length} sesión(es) de handoff.`, `${sessions.length} handoff session(s).`), sessions};
}

async function hoSync(args) {
  const language = langOf(args);
  const localPath = normPath(args.local_path);
  if (!isAllowedLocal(localPath)) throw err('local_path debe estar bajo ~/ o /sdcard/','local_path must be under ~/ or /sdcard/');
  const remote = validateRemote(args.remote);
  const direction = ['push','pull','both'].includes(args.direction) ? args.direction : 'both';
  const excludes = [...new Set([...DEFAULT_EXCLUDES, ...(Array.isArray(args.exclude)?args.exclude.map(String):[])])].slice(0,60);
  const dryRun = args.dry_run !== false;
  const deleteFlag = args.delete === true;
  const remoteSpec = `${remote.user}@${remote.host}:${remote.path}`;
  const push = buildRsync({src: localPath + '/', dest: remoteSpec, keyPath: remote.key_path, port: remote.port, excludes, deleteFlag, dryRun});
  const pull = buildRsync({src: remoteSpec + '/', dest: localPath + '/', keyPath: remote.key_path, port: remote.port, excludes, deleteFlag, dryRun});
  const commands = {};
  if (direction === 'push' || direction === 'both') commands.push = push;
  if (direction === 'pull' || direction === 'both') commands.pull = pull;
  const record = {sessionId: makeId('ho-sync'), kind:'sync', createdAt: now(), localPath, remote, direction, excludes, dryRun, delete: deleteFlag, commands};
  await pushSession(record);
  return {
    ok:true,
    summary: txt(language,
      `Comandos de sync (${direction}) generados. ${dryRun?'Con dry-run.':''}`,
      `Sync commands (${direction}) generated. ${dryRun?'With dry-run.':''}`),
    commands,
    excludes,
    record,
    safety: [txt(language,'No uses --delete sin revisar el dry-run.','Do not use --delete without reviewing dry-run.')]
  };
}

const TOOLS = {ho_pack: hoPack, ho_send: hoSend, ho_receive: hoReceive, ho_list: hoList, ho_sync: hoSync};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mcp_call') return;
  const {name, args, callId} = msg;
  const fn = TOOLS[name];
  const done = (payload) => { try { sendResponse({type:'mcp_result', callId, ...payload}); } catch(_) {} };
  if (!fn) { done({ok:false, error:`Unknown tool: ${String(name)}`}); return true; }
  Promise.resolve().then(() => fn(args || {})).then(result => done({ok:true, result})).catch(error => done({ok:false, error:String(error && error.message ? error.message : error)}));
  return true;
});
