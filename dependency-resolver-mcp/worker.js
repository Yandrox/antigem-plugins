'use strict';

// Dependency Resolver - verifica dependencias de plugins/mini apps de AntiGem.
// Offline/estático. No instala nada; dr_resolve solo genera comandos sugeridos.

const CHECKS_KEY = 'dr.checks';
const PLANS_KEY = 'dr.plans';
const LAST_CHECK = 'dr.lastCheck';
const LAST_PLAN = 'dr.lastPlan';
const MAX_STORE = 40;

function now(){return Date.now();}
function makeId(p){return `${p}_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;}
function langOf(a){return ['es','en','both'].includes(a&&a.language)?a.language:'both';}
function txt(l,es,en){if(l==='es')return es; if(l==='en')return en; return `${es} / ${en}`;}
function clamp(n,min,max,fb){const v=Number(n); return Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):fb;}
function norm(p){return String(p||'').trim().replace(/\/+$/,'');}
function isAllowed(p){const v=norm(p); return v.startsWith('~/')||v.startsWith('/sdcard/');}
function bytes(n){const x=Number(n)||0; if(x<1024) return `${x} B`; const u=['KiB','MiB','GiB']; let c=x/1024,i=0; while(c>=1024&&i<u.length-1){c/=1024;i++;} return `${c.toFixed(c>=10?0:1)} ${u[i]}`;}

async function load(key,fb){const v=await chrome.storage.local.get(key); return Object.prototype.hasOwnProperty.call(v,key)?v[key]:fb;}
async function save(key,val){await chrome.storage.local.set({[key]:val});}
async function push(key,item,max){const list=await load(key,[]); list.unshift(item); if(list.length>max) list.length=max; await save(key,list);}

async function readText(path){ try { return String(await chrome.antigem.readFile({path, encoding:'utf8'})); } catch(_) { return null; } }
async function statPath(path){ try { return await chrome.antigem.stat({path}); } catch(_) { return null; } }
async function listDir(path){ try { return await chrome.antigem.listFiles({path, limit: 2000}); } catch(_) { return null; } }

function addIssue(issues, severity, code, es, en, path, evidence){
  issues.push({severity, code, path:String(path||''), message:en, message_es:es, evidence:evidence?String(evidence).slice(0,240):''});
}

function detectKind(manifest, hint) {
  if (hint === 'plugin' || hint === 'miniapp') return hint;
  if (!manifest || typeof manifest !== 'object') return 'unknown';
  if (Array.isArray(manifest.mcp_tools) || manifest.background?.service_worker || manifest.permissions?.antigemFiles) return 'plugin';
  if (manifest.entry || manifest.manifest_version === 1 || (manifest.permissions && !Array.isArray(manifest.permissions) && typeof manifest.permissions === 'object')) return 'miniapp';
  if (manifest.manifest_version === 3) return 'plugin';
  return 'unknown';
}

async function resolveManifestTarget(inputPath) {
  const p = norm(inputPath);
  if (!p) throw new Error('path es obligatorio / path is required');
  const st = await statPath(p);
  if (!st) return {root:p, manifestPath:p.endsWith('manifest.json')?p:`${p}/manifest.json`, missing:true};
  if (st.isFile) {
    const root = p.replace(/\/manifest\.json$/,'');
    return {root, manifestPath:p, missing:false};
  }
  return {root:p, manifestPath:`${p}/manifest.json`, missing:false};
}

function parseSemver(v){
  const m = String(v||'').trim().match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
  if (!m) return null;
  return {major:+m[1], minor:+m[2], patch:+m[3], raw:String(v).trim()};
}
function cmpSemver(a,b){ // -1 a<b
  const pa=parseSemver(a), pb=parseSemver(b);
  if(!pa||!pb) return null;
  for(const k of ['major','minor','patch']){ if(pa[k]<pb[k]) return -1; if(pa[k]>pb[k]) return 1; }
  return 0;
}
function satisfies(version, range){
  const v = parseSemver(version);
  if (!v) return {ok:null, reason:'unparseable version'};
  const r = String(range||'').trim();
  if (!r || r==='*') return {ok:true};
  if (r.startsWith('>=')) { const c=cmpSemver(version,r.slice(2).trim()); return {ok:c!==null && c>=0}; }
  if (r.startsWith('>')) { const c=cmpSemver(version,r.slice(1).trim()); return {ok:c!==null && c>0}; }
  if (r.startsWith('<=')) { const c=cmpSemver(version,r.slice(2).trim()); return {ok:c!==null && c<=0}; }
  if (r.startsWith('<')) { const c=cmpSemver(version,r.slice(1).trim()); return {ok:c!==null && c<0}; }
  if (r.startsWith('=')) { const c=cmpSemver(version,r.slice(1).trim()); return {ok:c===0}; }
  if (r.startsWith('^')) {
    const base=parseSemver(r.slice(1).trim()); if(!base) return {ok:null, reason:'bad range'};
    if (v.major !== base.major) return {ok:false};
    return {ok: cmpSemver(version, base.raw) >= 0};
  }
  // exact
  const c=cmpSemver(version,r); return {ok:c===0};
}

const BIN_MAP = {
  node: {pkg:'nodejs', check:'command -v node'},
  npm: {pkg:'nodejs', check:'command -v npm'},
  pnpm: {pkg:'nodejs', check:'command -v pnpm'},
  python: {pkg:'python', check:'command -v python'},
  python3: {pkg:'python', check:'command -v python3'},
  pip: {pkg:'python', check:'command -v pip'},
  git: {pkg:'git', check:'command -v git'},
  rg: {pkg:'ripgrep', check:'command -v rg'},
  adb: {pkg:'android-tools', check:'command -v adb'},
  tar: {pkg:'tar', check:'command -v tar'},
  rsync: {pkg:'rsync', check:'command -v rsync'},
  ssh: {pkg:'openssh', check:'command -v ssh'},
  curl: {pkg:'curl', check:'command -v curl'},
  ffmpeg: {pkg:'ffmpeg', check:'command -v ffmpeg'},
  magick: {pkg:'imagemagick', check:'command -v magick'}
};

async function fileExists(path){
  const st = await statPath(path);
  return !!(st && (st.isFile || st.isDirectory));
}

async function readManifest(path){
  const txt = await readText(path);
  if (txt == null) return {error:'not_found'};
  try { const m = JSON.parse(txt); if(!m||typeof m!=='object'||Array.isArray(m)) return {error:'not_object'}; return {manifest:m, text:txt}; }
  catch(e){ return {error:'invalid_json', detail:String(e&&e.message||e)}; }
}

function collectDeclaredDeps(manifest, kind){
  const out = [];
  // explicit deps object: { "node": ">=18", "rg": "*", "npm:typescript": "^5" }
  const deps = manifest && typeof manifest.dependencies === 'object' && !Array.isArray(manifest.dependencies) ? manifest.dependencies : null;
  if (deps) {
    for (const [name, range] of Object.entries(deps)) out.push({name:String(name), range: typeof range==='string'?range:String(range), source:'dependencies'});
  }
  const peer = manifest && typeof manifest.peerDependencies === 'object' && !Array.isArray(manifest.peerDependencies) ? manifest.peerDependencies : null;
  if (peer) {
    for (const [name, range] of Object.entries(peer)) out.push({name:String(name), range: typeof range==='string'?range:String(range), source:'peerDependencies'});
  }
  // common hints
  if (Array.isArray(manifest?.mcp_tools) && manifest.mcp_tools.length) out.push({name:'node', range:'*', source:'implied:plugin-mcp'});
  if (kind==='miniapp') out.push({name:'antigem-miniapp-runtime', range:'*', source:'implied:miniapp'});
  return out;
}

async function detectSystemBinaries() {
  const found = {};
  for (const bin of Object.keys(BIN_MAP)) {
    // Heuristic: check common locations in this env (no shell execution). 
    const candidates = [
      `/data/user/0/ai.antigem/files/usr/bin/${bin}`,
      `/system/bin/${bin}`,
      `/system/xbin/${bin}`,
      `/vendor/bin/${bin}`
    ];
    let ok = false; let where = null;
    for (const c of candidates) { const st = await statPath(c); if (st && st.isFile) { ok=true; where=c; break; } }
    found[bin] = {present: ok, path: where};
  }
  // also detect termux/pkg presence
  const pkg = await statPath('/data/user/0/ai.antigem/files/usr/bin/pkg');
  found.pkg = {present: !!(pkg && pkg.isFile), path: pkg?.path || null};
  return found;
}

function checkManifestShape(manifest, kind, issues, manifestPath) {
  if (typeof manifest.name !== 'string' || !manifest.name.trim()) addIssue(issues,'high','MANIFEST_NAME','Falta name.','Missing name.',manifestPath,'');
  if (typeof manifest.version !== 'string' || !manifest.version.trim()) addIssue(issues,'medium','MANIFEST_VERSION','Falta version.','Missing version.',manifestPath,'');
  else if (!parseSemver(manifest.version)) addIssue(issues,'low','VERSION_NOT_SEMVER',`Versión no semver: ${manifest.version}`,`Non-semver version: ${manifest.version}`,manifestPath,manifest.version);
  if (kind === 'plugin') {
    if (manifest.manifest_version !== 3) addIssue(issues,'medium','PLUGIN_MV',`manifest_version=${manifest.manifest_version} (se espera 3).`,`manifest_version=${manifest.manifest_version} (expected 3).`,manifestPath,'');
    if (typeof manifest.id !== 'string' || !manifest.id.trim()) addIssue(issues,'medium','PLUGIN_ID','Falta id.','Missing id.',manifestPath,'');
    if (!Array.isArray(manifest.permissions)) addIssue(issues,'low','PLUGIN_PERMS','permissions ausente o no-array.','permissions missing or not array.',manifestPath,'');
    if (manifest.background?.service_worker && typeof manifest.background.service_worker !== 'string') addIssue(issues,'medium','PLUGIN_WORKER','background.service_worker inválido.','Invalid background.service_worker.',manifestPath,'');
  } else if (kind === 'miniapp') {
    if (manifest.manifest_version !== 1) addIssue(issues,'low','MINIAPP_MV',`manifest_version=${manifest.manifest_version} (se espera 1).`,`manifest_version=${manifest.manifest_version} (expected 1).`,manifestPath,'');
    if (typeof manifest.id !== 'string' || !manifest.id.trim()) addIssue(issues,'medium','MINIAPP_ID','Falta id.','Missing id.',manifestPath,'');
    if (typeof manifest.entry !== 'string' || !manifest.entry.trim()) addIssue(issues,'medium','MINIAPP_ENTRY','Falta entry.','Missing entry.',manifestPath,'');
  }
}

async function checkEntryAndFiles(manifest, root, kind, issues) {
  if (kind === 'plugin') {
    const sw = manifest?.background?.service_worker;
    if (sw) {
      const p = `${root}/${String(sw).replace(/^\/+/,'')}`;
      if (!(await fileExists(p))) addIssue(issues,'high','WORKER_MISSING','service_worker no existe.','service_worker file missing.',p,sw);
    }
    if (Array.isArray(manifest?.mcp_tools) && manifest.mcp_tools.length && !manifest?.background?.service_worker) {
      addIssue(issues,'high','TOOLS_NO_WORKER','Hay mcp_tools pero no background.service_worker.','mcp_tools declared but no background.service_worker.',root,'');
    }
  }
  if (kind === 'miniapp') {
    const entry = manifest?.entry;
    if (entry) {
      const p = `${root}/${String(entry).replace(/^\/+/,'')}`;
      if (!(await fileExists(p))) addIssue(issues,'high','ENTRY_MISSING','entry no existe.','entry file missing.',p,entry);
    }
  }
}

async function drCheck(args) {
  const language = langOf(args);
  const target = await resolveManifestTarget(args.path);
  const issues = [];
  const manifestRes = await readManifest(target.manifestPath);
  if (manifestRes.error) {
    addIssue(issues,'high','MANIFEST_READ',`No se pudo leer/parsear manifest: ${manifestRes.error}`,`Could not read/parse manifest: ${manifestRes.error}`,target.manifestPath, manifestRes.detail||'');
    const report = {checkId: makeId('check'), ts: now(), target, kind:'unknown', ok:false, issues, summary:{high:1,medium:0,low:0,info:0}, manifest:null, deps:[], system:null, conflicts:[]};
    await save(LAST_CHECK, report.checkId); await push(CHECKS_KEY, report, MAX_STORE);
    return {ok:false, summary: txt(language,'Manifest no legible.','Manifest not readable.'), report};
  }
  const manifest = manifestRes.manifest;
  const kind = detectKind(manifest, args.kind);
  checkManifestShape(manifest, kind, issues, target.manifestPath);
  await checkEntryAndFiles(manifest, target.root, kind, issues);

  // declared deps
  const declared = collectDeclaredDeps(manifest, kind);
  const system = args.check_system === false ? null : await detectSystemBinaries();
  const depResults = [];
  for (const dep of declared) {
    const name = dep.name;
    if (name.startsWith('npm:') || name.startsWith('pip:') || name.startsWith('pkg:')) {
      const [mgr, pkg] = name.split(':',2);
      depResults.push({name, range:dep.range, source:dep.source, status:'unknown', manager:mgr, package:pkg, note:'Package-manager dep cannot be verified offline; install manually from official source.'});
      addIssue(issues,'info','DEP_UNVERIFIED',`Dependencia ${name} no verificable offline.`,`Dependency ${name} cannot be verified offline.`,target.manifestPath,name);
      continue;
    }
    if (name === 'antigem-miniapp-runtime') {
      depResults.push({name, range:dep.range, source:dep.source, status:'ok', note:'AntiGem runtime implied.'});
      continue;
    }
    if (system && Object.prototype.hasOwnProperty.call(system, name)) {
      const ok = system[name].present;
      depResults.push({name, range:dep.range, source:dep.source, status: ok?'ok':'missing', found: system[name]});
      if (!ok) addIssue(issues,'high','DEP_MISSING',`Falta binario/dependencia: ${name}`,`Missing binary/dependency: ${name}`,target.manifestPath,name);
    } else if (system && !Object.prototype.hasOwnProperty.call(system, name)) {
      depResults.push({name, range:dep.range, source:dep.source, status:'unknown', note:'No local checker for this dependency.'});
      addIssue(issues,'low','DEP_UNKNOWN',`Dependencia no reconocida: ${name}`,`Unrecognized dependency: ${name}`,target.manifestPath,name);
    } else {
      depResults.push({name, range:dep.range, source:dep.source, status:'unchecked', note:'System check disabled.'});
    }
  }

  // conflicts with other manifests
  const conflicts = [];
  const compareWith = Array.isArray(args.compare_with) ? args.compare_with : [];
  for (const otherPath of compareWith) {
    const t2 = await resolveManifestTarget(otherPath);
    const r2 = await readManifest(t2.manifestPath);
    if (r2.error || !r2.manifest) continue;
    const m2 = r2.manifest;
    if (manifest.id && m2.id && manifest.id === m2.id && norm(t2.root) !== norm(target.root)) {
      const c = {type:'id_collision', id:manifest.id, a:target.root, b:t2.root, aVersion:manifest.version||null, bVersion:m2.version||null};
      conflicts.push(c);
      addIssue(issues,'high','CONFLICT_ID',`Colisión de id '${manifest.id}' con ${t2.root}`,`ID collision '${manifest.id}' with ${t2.root}`,t2.manifestPath,manifest.id);
      const cmp = (manifest.version && m2.version) ? cmpSemver(manifest.version, m2.version) : null;
      if (cmp != null && cmp < 0) addIssue(issues,'medium','CONFLICT_VERSION',`Versión local (${manifest.version}) es menor que ${m2.version} en ${t2.root}`,`Local version (${manifest.version}) is lower than ${m2.version} at ${t2.root}`,target.manifestPath,'');
    }
  }

  const summary = {high:0,medium:0,low:0,info:0};
  for (const i of issues) if (summary[i.severity]!=null) summary[i.severity]++; else summary.info++;
  const report = {checkId: makeId('check'), ts: now(), target, kind, manifest:{id:manifest.id||null,name:manifest.name||null,version:manifest.version||null,permissions:manifest.permissions||null,dependencies:manifest.dependencies||null}, deps:depResults, system, conflicts, issues, summary, ok: summary.high===0};
  await save(LAST_CHECK, report.checkId); await push(CHECKS_KEY, report, MAX_STORE);
  return {ok: report.ok, summary: txt(language, `Chequeo ${report.checkId}: ${summary.high} high, ${summary.medium} medium, ${summary.low} low.`, `Check ${report.checkId}: ${summary.high} high, ${summary.medium} medium, ${summary.low} low.`), report};
}

function buildInstallCommands(depResults) {
  const cmds = [];
  const missingBins = depResults.filter(d => d.status === 'missing' && BIN_MAP[d.name]);
  const pkgs = [...new Set(missingBins.map(d => BIN_MAP[d.name].pkg))];
  if (pkgs.length) {
    cmds.push({manager:'pkg', command:`pkg install ${pkgs.join(' ')}`, packages:pkgs, note:'Official Termux/AntiGem package manager. Run only after user confirmation.'});
  }
  for (const d of depResults) {
    if (typeof d.name === 'string' && d.name.startsWith('npm:')) {
      const pkg = d.name.slice(4);
      cmds.push({manager:'npm', command:`npm install ${pkg}`, packages:[pkg], note:'Install from official npm registry only after confirmation.'});
    }
    if (typeof d.name === 'string' && d.name.startsWith('pkg:')) {
      const pkg = d.name.slice(4);
      cmds.push({manager:'pkg', command:`pkg install ${pkg}`, packages:[pkg], note:'Official Termux/AntiGem package manager.'});
    }
    if (typeof d.name === 'string' && d.name.startsWith('pip:')) {
      const pkg = d.name.slice(4);
      cmds.push({manager:'pip', command:`pip install ${pkg}`, packages:[pkg], note:'Install from official PyPI only after confirmation.'});
    }
  }
  return cmds;
}

async function drResolve(args) {
  const language = langOf(args);
  const checks = await load(CHECKS_KEY, []);
  let report = null;
  if (args.report) report = checks.find(c => c.checkId === args.report) || null;
  if (!report && args.path) {
    const checked = await drCheck({path: args.path, kind: args.kind || 'auto', check_system: true, language});
    report = checked.report;
  }
  if (!report) report = checks[0] || null;
  if (!report) throw new Error('No hay reporte de chequeo. Ejecuta dr_check primero / No check report. Run dr_check first.');

  const missing = (report.deps||[]).filter(d => d.status === 'missing' || d.status === 'unknown');
  const commands = buildInstallCommands(report.deps||[]);
  const plan = {
    planId: makeId('plan'),
    ts: now(),
    checkId: report.checkId,
    target: report.target,
    manifest: report.manifest,
    missing,
    conflicts: report.conflicts || [],
    commands,
    authorized: args.install === true, // label only, never executes
    notes: [
      'This tool does not execute installs. Review and run commands manually only after explicit user confirmation.',
      'Use only official sources (pkg/Termux repos, npmjs, PyPI).'
    ]
  };
  await save(LAST_PLAN, plan.planId); await push(PLANS_KEY, plan, MAX_STORE);
  return {
    ok: missing.length === 0 && (report.conflicts||[]).length === 0,
    summary: txt(language,
      `Plan ${plan.planId}: ${missing.length} dependencia(s) faltante/desconocida, ${commands.length} comando(s) sugerido(s).`,
      `Plan ${plan.planId}: ${missing.length} missing/unknown dep(s), ${commands.length} suggested command(s).`),
    plan
  };
}

function renderReport(check, plan, language) {
  const L = (es,en)=>txt(language,es,en);
  const lines = [];
  lines.push(`# ${L('Informe de dependencias','Dependency report')}`);
  lines.push('');
  lines.push(`- ${L('Generado','Generated')}: ${new Date().toISOString()}`);
  if (check) {
    lines.push(`- ${L('Chequeo','Check')}: \`${check.checkId}\``);
    lines.push(`- ${L('Ruta','Path')}: \`${check.target?.manifestPath || check.target?.root || ''}\``);
    lines.push(`- ${L('Tipo','Kind')}: ${check.kind}`);
    if (check.manifest) lines.push(`- ${L('Manifest','Manifest')}: ${check.manifest.name||''} (${check.manifest.id||'?'}) v${check.manifest.version||'?'}`);
  }
  if (plan) lines.push(`- ${L('Plan','Plan')}: \`${plan.planId}\``);
  lines.push('');

  if (check) {
    lines.push(`## ${L('Resultado','Result')}`);
    lines.push('');
    lines.push(`- ${L('Estado','Status')}: **${check.ok ? L('OK','OK') : L('CON PROBLEMAS','ISSUES FOUND')}**`);
    lines.push(`- ${L('Resumen','Summary')}: high=${check.summary?.high||0}, medium=${check.summary?.medium||0}, low=${check.summary?.low||0}, info=${check.summary?.info||0}`);
    lines.push('');
    lines.push(`## ${L('Dependencias','Dependencies')}`);
    lines.push('');
    if (!check.deps || !check.deps.length) lines.push(L('Sin dependencias declaradas/detectadas.','No declared/detected dependencies.'));
    else {
      lines.push(`| ${L('Nombre','Name')} | ${L('Rango','Range')} | ${L('Estado','Status')} | ${L('Fuente','Source')} | ${L('Detalle','Detail')} |`);
      lines.push('|---|---|---|---|---|');
      for (const d of check.deps) {
        const detail = d.found?.path || d.note || d.package || '';
        lines.push(`| ${d.name} | ${d.range||'*'} | ${d.status} | ${d.source||''} | ${String(detail).replace(/\|/g,' ')} |`);
      }
    }
    lines.push('');
    if (check.conflicts && check.conflicts.length) {
      lines.push(`## ${L('Conflictos','Conflicts')}`);
      lines.push('');
      for (const c of check.conflicts) lines.push(`- ${c.type}: ${c.id} (${c.a} v${c.aVersion||'?'} ↔ ${c.b} v${c.bVersion||'?'})`);
      lines.push('');
    }
    if (check.issues && check.issues.length) {
      lines.push(`## ${L('Hallazgos','Findings')}`);
      lines.push('');
      for (const i of check.issues.slice(0,120)) {
        const msg = (language==='en'?i.message:(language==='es'?i.message_es:`${i.message_es} / ${i.message}`)).replace(/\n/g,' ');
        lines.push(`- **${String(i.severity).toUpperCase()}** [${i.code}] ${msg}${i.path?` (\`${i.path}\`)`:''}${i.evidence?` — ${i.evidence}`:''}`);
      }
      lines.push('');
    }
  }

  if (plan) {
    lines.push(`## ${L('Plan de resolución','Resolution plan')}`);
    lines.push('');
    lines.push(`- ${L('Autorizado por usuario (etiqueta)','User-authorized (label)')}: ${plan.authorized ? 'true' : 'false'}`);
    lines.push(`- ${L('Nota','Note')}: ${L('Este plugin no ejecuta instalaciones.','This plugin does not execute installs.')}`);
    lines.push('');
    if (plan.commands && plan.commands.length) {
      lines.push(`### ${L('Comandos sugeridos','Suggested commands')}`);
      lines.push('');
      for (const c of plan.commands) {
        lines.push(`- [${c.manager}] \`${c.command}\``);
        if (c.note) lines.push(`  - ${c.note}`);
      }
      lines.push('');
    } else {
      lines.push(L('No hay comandos de instalación sugeridos.','No install commands suggested.'));
      lines.push('');
    }
  }

  lines.push(`## ${L('Seguridad','Safety')}`);
  lines.push('');
  lines.push(L('- No se instala nada automáticamente. Confirma con el usuario antes de ejecutar comandos.','- Nothing is installed automatically. Confirm with the user before running commands.'));
  lines.push(L('- Usa solo fuentes oficiales (pkg/Termux, npmjs, PyPI).','- Use only official sources (pkg/Termux, npmjs, PyPI).'));
  return lines.join('\n');
}

async function drReport(args) {
  const language = langOf(args);
  const checks = await load(CHECKS_KEY, []);
  const plans = await load(PLANS_KEY, []);
  const check = args.check ? checks.find(c=>c.checkId===args.check) : (checks[0] || null);
  const plan = args.plan ? plans.find(p=>p.planId===args.plan) : (plans[0] || null);
  if (!check && !plan) throw new Error('No hay chequeo/plan previo / No previous check/plan');
  const markdown = renderReport(check, plan, language);
  let saved = null;
  const out = typeof args.output === 'string' ? norm(args.output) : '';
  const dryRun = args.dry_run !== false;
  if (out) {
    if (!isAllowed(out)) throw new Error('output debe estar bajo ~/ o /sdcard/ / output must be under ~/ or /sdcard/');
    if (!/\.md$/i.test(out)) throw new Error('output debe terminar en .md / output must end with .md');
    if (!dryRun) { await chrome.antigem.writeFile({path: out, data: markdown, encoding:'utf8'}); saved = {path: out, bytes: markdown.length}; }
    else saved = {path: out, bytes: markdown.length, dryRun:true};
  }
  return {ok:true, summary: txt(language,'Informe generado.','Report generated.'), markdown, saved, checkId: check?.checkId||null, planId: plan?.planId||null};
}

const TOOLS = {dr_check: drCheck, dr_resolve: drResolve, dr_report: drReport};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mcp_call') return;
  const {name, args, callId} = msg;
  const fn = TOOLS[name];
  const done = (payload) => { try { sendResponse({type:'mcp_result', callId, ...payload}); } catch(_) {} };
  if (!fn) { done({ok:false, error:`Unknown tool: ${String(name)}`}); return true; }
  Promise.resolve().then(() => fn(args || {})).then(result => done({ok:true, result})).catch(error => done({ok:false, error:String(error && error.message ? error.message : error)}));
  return true;
});
