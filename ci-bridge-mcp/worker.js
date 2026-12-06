'use strict';

// CI Bridge - prepara triggers/status/download para GitHub Actions y GitLab CI.
// No ejecuta comandos ni llama APIs. Nunca guarda tokens; usa nombres de env vars.

const RECORDS_KEY = 'cb.records';
const MAX_RECORDS = 80;

function now(){return Date.now();}
function makeId(p){return `${p}_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;}
function langOf(a){return ['es','en','both'].includes(a&&a.language)?a.language:'both';}
function txt(l,es,en){if(l==='es')return es; if(l==='en')return en; return `${es} / ${en}`;}
function clamp(n,min,max,fb){const v=Number(n); return Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):fb;}
function norm(p){return String(p||'').trim().replace(/\/+$/,'');}
function isAllowedLocal(p){const v=norm(p); return v.startsWith('~/')||v.startsWith('/sdcard/');}
function err(es,en){return new Error(`${es} / ${en}`);}
function q(v){return "'" + String(v).replace(/'/g, "'\\''") + "'";}
function safeLabel(s){return String(s||'ci').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'ci';}

async function load(key,fb){const v=await chrome.storage.local.get(key); return Object.prototype.hasOwnProperty.call(v,key)?v[key]:fb;}
async function save(key,val){await chrome.storage.local.set({[key]:val});}
async function pushRecord(rec){const list=await load(RECORDS_KEY,[]); list.unshift(rec); if(list.length>MAX_RECORDS) list.length=MAX_RECORDS; await save(RECORDS_KEY,list);}

function normRepo(provider, repo) {
  const r = String(repo||'').trim();
  if (!r) throw err('repo es obligatorio','repo is required');
  if (provider === 'github') {
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r)) throw err('repo GitHub inválido (usa owner/name)','Invalid GitHub repo (use owner/name)');
    return r;
  }
  // gitlab: project id or path-like (group/project)
  if (!/^[A-Za-z0-9_.\-\/]+$/.test(r)) throw err('repo/proyecto GitLab inválido','Invalid GitLab repo/project');
  return r;
}
function normRef(ref){ const v=String(ref||'main').trim(); if(!/^[A-Za-z0-9._\/-]+$/.test(v)) throw err('ref inválida','Invalid ref'); return v; }
function normWorkflow(provider, wf){
  const v = String(wf||'').trim();
  if (!v) throw err('workflow es obligatorio','workflow is required');
  if (!/^[A-Za-z0-9._\/-]+$/.test(v)) throw err('workflow inválido','Invalid workflow');
  return v;
}
function normRunId(id){
  const v = String(id||'').trim();
  if (!/^[A-Za-z0-9._-]+$/.test(v)) throw err('run_id inválido','Invalid run_id');
  return v;
}
function tokenEnv(provider, name){
  const def = provider==='github' ? 'GITHUB_TOKEN' : 'GITLAB_TOKEN';
  const v = String(name||def).trim();
  if (!/^[A-Z_][A-Z0-9_]*$/.test(v)) throw err('token_env inválido (usa NOMBRE_ENV)','Invalid token_env (use ENV_NAME)');
  return v;
}

function redactTokenPlaceholders(text) {
  // Ensure we never emit actual token values, only env refs.
  return String(text).replace(/(Bearer\s+)[A-Za-z0-9._-]+/g, '$1$TOKEN');
}

async function cbTrigger(args) {
  const language = langOf(args);
  const provider = args.provider;
  if (!['github','gitlab'].includes(provider)) throw err('provider inválido','Invalid provider');
  const repo = normRepo(provider, args.repo);
  const workflow = normWorkflow(provider, args.workflow);
  const ref = normRef(args.ref);
  const env = tokenEnv(provider, args.token_env);
  const inputs = (args.inputs && typeof args.inputs === 'object' && !Array.isArray(args.inputs)) ? args.inputs : {};
  const label = safeLabel(args.label || workflow);

  let command = '';
  let api = null;
  if (provider === 'github') {
    // gh is safest UX; avoids putting token literal in command line
    const inputFlags = Object.entries(inputs).map(([k,v]) => ` -f ${q(`${k}=${String(v)}`)}`).join('');
    command = `gh workflow run ${q(workflow)} --repo ${q(repo)} --ref ${q(ref)}${inputFlags}`;
    api = {
      method: 'POST',
      url: `https://api.github.com/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
      headers: {Authorization: `Bearer $${env}`, Accept: 'application/vnd.github+json'},
      body: {ref, inputs}
    };
  } else {
    const project = encodeURIComponent(repo);
    // GitLab trigger API (uses trigger token var) or pipeline API; provide both as templates.
    command = `curl -sS -X POST --fail-with-body -H ${q(`PRIVATE-TOKEN: $${env}`)} ${q(`https://gitlab.com/api/v4/projects/${project}/pipeline`)} -d ${q(`ref=${ref}`)}`;
    api = {
      method: 'POST',
      url: `https://gitlab.com/api/v4/projects/${project}/pipeline`,
      headers: {'PRIVATE-TOKEN': `$${env}`},
      body: {ref, variables: inputs}
    };
  }

  const record = {recordId: makeId('cb'), kind:'trigger', ts: now(), provider, repo, workflow, ref, label, tokenEnv: env, inputsKeys: Object.keys(inputs), command: redactTokenPlaceholders(command), api};
  await pushRecord(record);
  return {
    ok: true,
    summary: txt(language,
      `Trigger preparado (${provider}). No se ejecutó; usa ${env} desde tu entorno (no pegues tokens).`,
      `Trigger prepared (${provider}). Not executed; use ${env} from your environment (do not paste tokens).`),
    record,
    command,
    api,
    safety: [
      txt(language,'No guardes ni pegues tokens en el chat/comandos; usa variables de entorno.', 'Do not store/paste tokens in chat/commands; use env vars.'),
      txt(language,'Revisa repo/workflow/ref antes de ejecutar.', 'Review repo/workflow/ref before running.')
    ]
  };
}

async function findRecord(id){
  const list = await load(RECORDS_KEY, []);
  return list.find(r => r.recordId === id) || null;
}

async function cbStatus(args) {
  const language = langOf(args);
  let provider = args.provider;
  let repo = args.repo;
  let runId = args.run_id ? normRunId(args.run_id) : '';
  let env = args.token_env;
  let baseRecord = null;
  if (args.record_id) {
    baseRecord = await findRecord(String(args.record_id));
    if (!baseRecord) throw err('record_id no encontrado','record_id not found');
    provider = provider || baseRecord.provider;
    repo = repo || baseRecord.repo;
    env = env || baseRecord.tokenEnv;
  }
  if (!['github','gitlab'].includes(provider)) throw err('provider requerido','provider required');
  repo = normRepo(provider, repo);
  env = tokenEnv(provider, env);

  let command = '';
  let api = null;
  if (provider === 'github') {
    // If no run id, list recent runs for workflow
    if (runId) {
      command = `gh run view ${q(runId)} --repo ${q(repo)} --json status,conclusion,name,headBranch,headSha,url,createdAt,updatedAt`;
      api = {method:'GET', url:`https://api.github.com/repos/${repo}/actions/runs/${encodeURIComponent(runId)}`, headers:{Authorization:`Bearer $${env}`, Accept:'application/vnd.github+json'}};
    } else {
      const wf = baseRecord?.workflow ? q(baseRecord.workflow) : '';
      command = `gh run list --repo ${q(repo)}${wf?` --workflow ${wf}`:''} --limit 10`;
      api = {method:'GET', url:`https://api.github.com/repos/${repo}/actions/runs?per_page=10`, headers:{Authorization:`Bearer $${env}`, Accept:'application/vnd.github+json'}};
    }
  } else {
    const project = encodeURIComponent(repo);
    if (runId) {
      command = `curl -sS --fail-with-body -H ${q(`PRIVATE-TOKEN: $${env}`)} ${q(`https://gitlab.com/api/v4/projects/${project}/pipelines/${encodeURIComponent(runId)}`)}`;
      api = {method:'GET', url:`https://gitlab.com/api/v4/projects/${project}/pipelines/${encodeURIComponent(runId)}`, headers:{'PRIVATE-TOKEN':`$${env}`}};
    } else {
      command = `curl -sS --fail-with-body -H ${q(`PRIVATE-TOKEN: $${env}`)} ${q(`https://gitlab.com/api/v4/projects/${project}/pipelines?per_page=10`)}`;
      api = {method:'GET', url:`https://gitlab.com/api/v4/projects/${project}/pipelines?per_page=10`, headers:{'PRIVATE-TOKEN':`$${env}`}};
    }
  }

  const record = {recordId: makeId('cb-status'), kind:'status', ts: now(), provider, repo, runId: runId||null, tokenEnv: env, command: redactTokenPlaceholders(command), api, sourceRecord: baseRecord?.recordId || null};
  await pushRecord(record);
  return {ok:true, summary: txt(language,'Consulta de estado preparada (no ejecutada).','Status check prepared (not executed).'), record, command, api};
}

async function cbDownload(args) {
  const language = langOf(args);
  let provider = args.provider;
  let repo = args.repo;
  let runId = args.run_id ? normRunId(args.run_id) : '';
  let env = args.token_env;
  let baseRecord = null;
  if (args.record_id) {
    baseRecord = await findRecord(String(args.record_id));
    if (!baseRecord) throw err('record_id no encontrado','record_id not found');
    provider = provider || baseRecord.provider;
    repo = repo || baseRecord.repo;
    env = env || baseRecord.tokenEnv;
  }
  if (!['github','gitlab'].includes(provider)) throw err('provider requerido','provider required');
  repo = normRepo(provider, repo);
  env = tokenEnv(provider, env);
  if (!runId) throw err('run_id es obligatorio (o usa record con runId)','run_id is required (or use record with runId)');
  const outDir = norm(args.output_dir || '~/Downloads/ci-artifacts');
  if (!isAllowedLocal(outDir)) throw err('output_dir debe estar bajo ~/ o /sdcard/','output_dir must be under ~/ or /sdcard/');
  const artifactName = String(args.artifact_name||'').trim();

  let command = '';
  let api = null;
  if (provider === 'github') {
    const nameFlag = artifactName ? ` -n ${q(artifactName)}` : '';
    command = `mkdir -p ${q(outDir)} && gh run download ${q(runId)} --repo ${q(repo)} -D ${q(outDir)}${nameFlag}`;
    api = {method:'GET', url:`https://api.github.com/repos/${repo}/actions/runs/${encodeURIComponent(runId)}/artifacts`, headers:{Authorization:`Bearer $${env}`, Accept:'application/vnd.github+json'}, note:'List artifacts, then download archive via artifact id.'};
  } else {
    const project = encodeURIComponent(repo);
    command = `mkdir -p ${q(outDir)} && curl -sS --fail-with-body -L -H ${q(`PRIVATE-TOKEN: $${env}`)} ${q(`https://gitlab.com/api/v4/projects/${project}/pipelines/${encodeURIComponent(runId)}/jobs`)} -o ${q(`${outDir}/pipeline-${runId}-jobs.json`)} && echo ${q('Review jobs JSON then download job artifacts by job id')}`;
    api = {method:'GET', url:`https://gitlab.com/api/v4/projects/${project}/pipelines/${encodeURIComponent(runId)}/jobs`, headers:{'PRIVATE-TOKEN':`$${env}`}};
  }

  const record = {recordId: makeId('cb-dl'), kind:'download', ts: now(), provider, repo, runId, outputDir: outDir, artifactName: artifactName||null, tokenEnv: env, command: redactTokenPlaceholders(command), api, sourceRecord: baseRecord?.recordId || null};
  await pushRecord(record);
  return {ok:true, summary: txt(language,'Comando de descarga preparado (no ejecutado).','Download command prepared (not executed).'), record, command, api, safety:[txt(language,'Verifica el run_id/repo y el destino antes de ejecutar.','Verify run_id/repo and destination before running.')]};
}

async function cbList(args) {
  const language = langOf(args);
  const provider = ['github','gitlab','all'].includes(args.provider) ? args.provider : 'all';
  const limit = clamp(args.limit, 1, 100, 20);
  let list = await load(RECORDS_KEY, []);
  if (provider !== 'all') list = list.filter(r => r.provider === provider);
  list = list.slice(0, limit).map(r => ({recordId:r.recordId, kind:r.kind, ts:r.ts, provider:r.provider, repo:r.repo, workflow:r.workflow||null, ref:r.ref||null, runId:r.runId||null, label:r.label||null, outputDir:r.outputDir||null}));
  return {ok:true, count:list.length, summary: txt(language, `${list.length} registro(s) CI.`, `${list.length} CI record(s).`), records:list};
}

const TOOLS = {cb_trigger: cbTrigger, cb_status: cbStatus, cb_download: cbDownload, cb_list: cbList};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mcp_call') return;
  const {name, args, callId} = msg;
  const fn = TOOLS[name];
  const done = (payload) => { try { sendResponse({type:'mcp_result', callId, ...payload}); } catch(_) {} };
  if (!fn) { done({ok:false, error:`Unknown tool: ${String(name)}`}); return true; }
  Promise.resolve().then(() => fn(args || {})).then(result => done({ok:true, result})).catch(error => done({ok:false, error:String(error && error.message ? error.message : error)}));
  return true;
});
