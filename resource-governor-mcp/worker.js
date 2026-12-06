'use strict';

// Resource Governor - monitoriza recursos y gestiona políticas de límites.
// No ejecuta señales/comandos directamente: genera comandos seguros para que el agente
// los ejecute con autorización del usuario. Lee /proc y sysfs cuando están disponibles.

const HISTORY_KEY = 'rg.history';
const LIMITS_KEY = 'rg.limits';
const MAX_HISTORY = 300;

function clamp(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function now() { return Date.now(); }

function txt(language, es, en) {
  if (language === 'es') return es;
  if (language === 'en') return en;
  return `${es} / ${en}`;
}

function langOf(args) {
  return ['es', 'en', 'both'].includes(args && args.language) ? args.language : 'both';
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function load(key, fallback) {
  const v = await chrome.storage.local.get(key);
  return Object.prototype.hasOwnProperty.call(v, key) ? v[key] : fallback;
}

async function save(key, value) {
  await chrome.storage.local.set({[key]: value});
}

async function pushHistory(entry) {
  const history = await load(HISTORY_KEY, []);
  history.unshift(entry);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  await save(HISTORY_KEY, history);
  return entry;
}

function safePattern(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 120);
}

function matchPattern(haystack, pattern) {
  const p = safePattern(pattern).toLowerCase();
  if (!p) return true;
  return String(haystack || '').toLowerCase().includes(p);
}

function shellQuote(value) {
  return "'" + String(value).replace(/'/g, "'\\''") + "'";
}

async function readTextFile(path) {
  try {
    return String(await chrome.antigem.readFile({path, encoding: 'utf8'}));
  } catch (_) {
    return null;
  }
}

async function readFirstExisting(paths) {
  for (const path of paths) {
    const text = await readTextFile(path);
    if (text != null) return {path, text};
  }
  return null;
}

function parseMeminfo(text) {
  const out = {};
  for (const line of String(text || '').split(/\n/)) {
    const m = /^([A-Za-z_]+):\s+(\d+)\s*kB/i.exec(line.trim());
    if (m) out[m[1]] = Number(m[2]) * 1024;
  }
  const total = out.MemTotal || 0;
  const available = out.MemAvailable || (out.MemFree || 0) + (out.Buffers || 0) + (out.Cached || 0);
  const used = total > available ? total - available : 0;
  return {
    totalBytes: total,
    availableBytes: available,
    usedBytes: used,
    usedPct: total ? +(used * 100 / total).toFixed(2) : null,
    swapTotalBytes: out.SwapTotal || 0,
    swapFreeBytes: out.SwapFree || 0
  };
}

function parseLoadavg(text) {
  const parts = String(text || '').trim().split(/\s+/);
  const nums = parts.slice(0, 3).map(v => Number(v)).filter(Number.isFinite);
  return {
    load1: nums[0] ?? null,
    load5: nums[1] ?? null,
    load15: nums[2] ?? null,
    raw: String(text || '').trim().slice(0, 200)
  };
}

function parseTotalCpuTicks(text) {
  // /proc/stat first line: cpu  user nice system idle iowait irq softirq steal ...
  const line = String(text || '').split(/\n/).find(l => /^cpu\s/.test(l));
  if (!line) return null;
  const parts = line.trim().split(/\s+/).slice(1).map(n => Number(n));
  if (!parts.length || parts.some(n => !Number.isFinite(n))) return null;
  const total = parts.reduce((a, b) => a + b, 0);
  const idle = (parts[3] || 0) + (parts[4] || 0); // idle + iowait
  return {total, idle, active: total - idle};
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseProcStatus(text) {
  const out = {};
  for (const line of String(text || '').split(/\n/)) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    out[key] = value;
  }
  const rssMatch = /(\d+)\s*kB/i.exec(out.VmRSS || '');
  const vmsMatch = /(\d+)\s*kB/i.exec(out.VmSize || '');
  const threads = Number(out.Threads || 0);
  return {
    name: out.Name || null,
    state: out.State || null,
    uid: out.Uid || null,
    rssBytes: rssMatch ? Number(rssMatch[1]) * 1024 : null,
    vmBytes: vmsMatch ? Number(vmsMatch[1]) * 1024 : null,
    threads: Number.isFinite(threads) && threads > 0 ? threads : null
  };
}

function parseProcStat(text) {
  // Format: pid (comm) state ...
  const raw = String(text || '').trim();
  const m = /^(\d+)\s+\((.*)\)\s+([A-Z])\s+(.*)$/.exec(raw);
  if (!m) return null;
  const rest = m[4].trim().split(/\s+/);
  // rest[0]=ppid ... utime is index 11 from rest start? easier use fixed offsets from after state.
  // Fields after state: ppid pgrp session tty_nr tpgid flags minflt cminflt majflt cmajflt utime stime ...
  const utime = Number(rest[10]);
  const stime = Number(rest[11]);
  const starttime = Number(rest[18]);
  return {
    pid: Number(m[1]),
    comm: m[2],
    state: m[3],
    ppid: Number(rest[0]),
    utime: Number.isFinite(utime) ? utime : null,
    stime: Number.isFinite(stime) ? stime : null,
    starttime: Number.isFinite(starttime) ? starttime : null
  };
}

async function readProcProcess(pid) {
  const pidNum = Number(pid);
  if (!Number.isInteger(pidNum) || pidNum <= 0) return null;
  const base = `/proc/${pidNum}`;
  const [statusText, cmdText, statText] = await Promise.all([
    readTextFile(`${base}/status`),
    readTextFile(`${base}/cmdline`),
    readTextFile(`${base}/stat`)
  ]);
  if (!statusText && !cmdText && !statText) return null;
  const status = parseProcStatus(statusText || '');
  const stat = parseProcStat(statText || '');
  const cmdline = String(cmdText || '').replace(/\0/g, ' ').trim();
  return {
    pid: pidNum,
    name: status.name || stat?.comm || null,
    cmdline: cmdline || status.name || stat?.comm || '',
    state: (status.state || stat?.state || '').slice(0, 40) || null,
    ppid: stat?.ppid ?? null,
    rssBytes: status.rssBytes,
    vmBytes: status.vmBytes,
    threads: status.threads,
    utime: stat?.utime ?? null,
    stime: stat?.stime ?? null,
    starttime: stat?.starttime ?? null,
    source: base
  };
}

function totalProcessTicks(proc) {
  if (!proc || !Number.isFinite(proc.utime) || !Number.isFinite(proc.stime)) return null;
  return proc.utime + proc.stime;
}

async function sampleProcessCpu(processes, sampleMs) {
  const ms = clamp(sampleMs, 100, 5000, 1000);
  const list = Array.isArray(processes) ? processes : [];
  const beforeProc = new Map(list.map(p => [p.pid, totalProcessTicks(p)]));
  const beforeTotal = parseTotalCpuTicks(await readTextFile('/proc/stat'));
  await sleep(ms);
  const afterProcs = [];
  for (const proc of list) {
    const after = await readProcProcess(proc.pid);
    if (after) afterProcs.push(after);
  }
  const afterTotal = parseTotalCpuTicks(await readTextFile('/proc/stat'));
  const totalDelta = (beforeTotal && afterTotal) ? (afterTotal.total - beforeTotal.total) : null;
  const out = afterProcs.map(after => {
    const beforeTicks = beforeProc.get(after.pid);
    const afterTicks = totalProcessTicks(after);
    let cpuPctTotal = null;
    if (Number.isFinite(beforeTicks) && Number.isFinite(afterTicks) && Number.isFinite(totalDelta) && totalDelta > 0) {
      const delta = Math.max(0, afterTicks - beforeTicks);
      cpuPctTotal = +(delta * 100 / totalDelta).toFixed(2); // % of total CPU time in interval (100% = all cores fully used)
    }
    return {
      ...after,
      cpuSampleMs: ms,
      cpuDeltaTicks: (Number.isFinite(beforeTicks) && Number.isFinite(afterTicks)) ? Math.max(0, afterTicks - beforeTicks) : null,
      cpuPctTotal,
      cpuPct: cpuPctTotal // alias
    };
  });
  return {sampleMs: ms, totalCpuTicksDelta: totalDelta, processes: out};
}

async function readBattery() {
  // Try common sysfs locations. May not be readable on all devices.
  const bases = [
    '/sys/class/power_supply/battery',
    '/sys/class/power_supply/Battery',
    '/sys/class/power_supply/bms'
  ];
  for (const base of bases) {
    const capacity = await readTextFile(`${base}/capacity`);
    if (capacity == null) continue;
    const [status, temp, currentNow, voltageNow] = await Promise.all([
      readTextFile(`${base}/status`),
      readTextFile(`${base}/temp`),
      readTextFile(`${base}/current_now`),
      readTextFile(`${base}/voltage_now`)
    ]);
    const pct = Number(String(capacity).trim());
    const tempRaw = Number(String(temp || '').trim());
    return {
      available: true,
      source: base,
      levelPct: Number.isFinite(pct) ? pct : null,
      status: String(status || '').trim() || null,
      temperatureC: Number.isFinite(tempRaw) ? +(tempRaw / 10).toFixed(1) : null,
      currentNow: String(currentNow || '').trim() || null,
      voltageNow: String(voltageNow || '').trim() || null
    };
  }
  return {available: false, reason: 'battery sysfs not readable'};
}

async function collectStatus(args) {
  const [memText, loadText] = await Promise.all([
    readTextFile('/proc/meminfo'),
    readTextFile('/proc/loadavg')
  ]);
  const battery = await readBattery();
  const mem = parseMeminfo(memText || '');
  const loadavg = parseLoadavg(loadText || '');

  const limits = args.include_limits === false ? [] : await load(LIMITS_KEY, []);
  const requestedPids = Array.isArray(args.pids) ? args.pids : [];
  const trackedPids = limits.map(l => l.pid).filter(Number.isInteger);
  const pids = [...new Set([...requestedPids, ...trackedPids])]
    .map(n => Number(n))
    .filter(n => Number.isInteger(n) && n > 0)
    .slice(0, 40);

  const firstPass = [];
  for (const pid of pids) {
    const proc = await readProcProcess(pid);
    if (!proc) continue;
    if (!matchPattern(`${proc.name} ${proc.cmdline}`, args.pattern)) continue;
    firstPass.push(proc);
  }

  const sampleMs = args.sample_ms == null ? 1000 : clamp(args.sample_ms, 100, 5000, 1000);
  const wantSample = args.sample_cpu !== false && firstPass.length > 0;
  const sampled = wantSample ? await sampleProcessCpu(firstPass, sampleMs) : {sampleMs: 0, totalCpuTicksDelta: null, processes: firstPass};

  const processes = sampled.processes.map(proc => {
    const matchedLimits = limits.filter(l => l.enabled && (l.pid === proc.pid || (l.pattern && matchPattern(`${proc.name} ${proc.cmdline}`, l.pattern))));
    return {
      ...proc,
      rssMiB: proc.rssBytes != null ? +(proc.rssBytes / 1048576).toFixed(2) : null,
      vmMiB: proc.vmBytes != null ? +(proc.vmBytes / 1048576).toFixed(2) : null,
      limits: matchedLimits.map(l => ({id: l.id, label: l.label, action: l.action, maxCpuPct: l.maxCpuPct ?? null, maxRssMb: l.maxRssMb ?? null}))
    };
  });

  return {
    timestamp: now(),
    memory: mem,
    load: loadavg,
    battery,
    processCount: processes.length,
    sample: {enabled: wantSample, sampleMs: sampled.sampleMs, totalCpuTicksDelta: sampled.totalCpuTicksDelta},
    processes,
    notes: [
      !memText ? 'meminfo not readable' : null,
      !loadText ? 'loadavg not readable' : null,
      !requestedPids.length && !trackedPids.length ? 'no pids requested and no tracked limits' : null,
      wantSample && sampled.totalCpuTicksDelta == null ? 'cpu delta unavailable (/proc/stat unreadable or no delta)' : null
    ].filter(Boolean)
  };
}

function validateLimitArgs(args) {
  const pid = args.pid == null ? null : Number(args.pid);
  const pattern = safePattern(args.pattern);
  if (pid == null && !pattern) {
    throw new Error('pid o pattern es obligatorio / pid or pattern is required');
  }
  if (pid != null && (!Number.isInteger(pid) || pid <= 0)) {
    throw new Error('pid inválido / invalid pid');
  }
  const maxCpuPct = args.max_cpu_pct == null ? null : clamp(args.max_cpu_pct, 1, 1000, null);
  const maxRssMb = args.max_rss_mb == null ? null : clamp(args.max_rss_mb, 1, 1048576, null);
  if (maxCpuPct == null && maxRssMb == null && args.nice == null && args.action == null) {
    // allow pattern-only tracking policy but make it explicit
  }
  const nice = args.nice == null ? 10 : clamp(args.nice, -20, 19, 10);
  const action = ['warn', 'pause', 'resume', 'kill'].includes(args.action) ? args.action : 'warn';
  const enabled = args.enabled !== false;
  const label = typeof args.label === 'string' && args.label.trim() ? args.label.trim().slice(0, 80) : (pattern || `pid:${pid}`);
  return {pid, pattern, maxCpuPct, maxRssMb, nice, action, enabled, label};
}

function buildCommands(limit) {
  const cmds = [];
  const pid = limit.pid;
  if (Number.isInteger(pid)) {
    cmds.push({
      purpose: 'inspect',
      command: `ps -o pid,ppid,pcpu,rss,stat,args -p ${pid} 2>/dev/null || cat /proc/${pid}/status 2>/dev/null | head -20`
    });
    cmds.push({purpose: 'renice', command: `renice -n ${Number(limit.nice)} -p ${pid}`});
    if (limit.maxCpuPct != null) {
      cmds.push({
        purpose: 'cpulimit',
        command: `command -v cpulimit >/dev/null 2>&1 && cpulimit -p ${pid} -l ${Number(limit.maxCpuPct)} -b || echo "cpulimit not installed"`
      });
    }
    if (limit.action === 'pause') cmds.push({purpose: 'pause', command: `kill -STOP ${pid}`});
    if (limit.action === 'resume') cmds.push({purpose: 'resume', command: `kill -CONT ${pid}`});
    if (limit.action === 'kill') cmds.push({purpose: 'kill', command: `kill -TERM ${pid}`});
  } else if (limit.pattern) {
    const p = shellQuote(limit.pattern);
    cmds.push({purpose: 'find', command: `ps -A -o pid,ppid,pcpu,rss,args | grep -F -- ${p} | grep -v grep`});
    cmds.push({purpose: 'note', command: `# Resolve the real PID first, then apply renice/cpulimit/kill to that PID only.`});
  }
  return cmds;
}

async function rgStatus(args) {
  const language = langOf(args);
  const status = await collectStatus(args || {});
  const summary = {
    memoryUsedPct: status.memory.usedPct,
    load1: status.load.load1,
    batteryPct: status.battery.levelPct ?? null,
    processes: status.processCount
  };
  const entry = await pushHistory({id: makeId('snap'), kind: 'snapshot', ts: status.timestamp, summary, pids: status.processes.map(p => p.pid)});
  return {
    ok: true,
    summary: txt(language,
      `Estado capturado: RAM ${summary.memoryUsedPct ?? '?'}%, load1 ${summary.load1 ?? '?'}, procesos ${summary.processes}.`,
      `Status captured: RAM ${summary.memoryUsedPct ?? '?'}%, load1 ${summary.load1 ?? '?'}, processes ${summary.processes}.`),
    status,
    historyId: entry.id
  };
}

async function rgSetLimit(args) {
  const language = langOf(args);
  const limit = validateLimitArgs(args || {});
  const limits = await load(LIMITS_KEY, []);
  const record = {
    id: makeId('limit'),
    ...limit,
    createdAt: now(),
    updatedAt: now()
  };
  // Update existing same pid+pattern+label policy
  const idx = limits.findIndex(l => (l.pid ?? null) === (record.pid ?? null) && l.pattern === record.pattern && l.label === record.label);
  if (idx >= 0) {
    record.id = limits[idx].id;
    record.createdAt = limits[idx].createdAt;
    limits[idx] = record;
  } else {
    limits.unshift(record);
  }
  await save(LIMITS_KEY, limits.slice(0, 200));
  const commands = buildCommands(record);
  await pushHistory({id: makeId('act'), kind: 'limit', ts: now(), pid: record.pid, pattern: record.pattern, action: 'set_limit', limitId: record.id});
  return {
    ok: true,
    summary: txt(language,
      `Límite registrado (${record.label}). La herramienta no ejecuta cambios; aplica los comandos sugeridos solo si el PID es correcto.`,
      `Limit registered (${record.label}). The tool does not apply changes; run suggested commands only if the PID is correct.`),
    limit: record,
    commands,
    note: txt(language,
      'Para procesos que aún no existen usa pattern y aplica el límite después de obtener el PID real.',
      'For processes that do not exist yet use pattern and apply the limit after resolving the real PID.')
  };
}

async function rgGetLimits(args) {
  const language = langOf(args);
  const pid = args.pid == null ? null : Number(args.pid);
  const pattern = safePattern(args.pattern).toLowerCase();
  const enabledOnly = args.enabled_only === true;
  const limit = clamp(args.limit, 1, 200, 50);
  let limits = await load(LIMITS_KEY, []);
  if (pid != null && Number.isInteger(pid)) limits = limits.filter(l => l.pid === pid);
  if (pattern) limits = limits.filter(l => `${l.pattern} ${l.label}`.toLowerCase().includes(pattern));
  if (enabledOnly) limits = limits.filter(l => l.enabled);
  limits = limits.slice(0, limit);
  return {
    ok: true,
    count: limits.length,
    summary: txt(language, `${limits.length} límite(s) encontrados.`, `${limits.length} limit(s) found.`),
    limits
  };
}

async function rgKill(args) {
  const language = langOf(args);
  const pid = Number(args && args.pid);
  if (!Number.isInteger(pid) || pid <= 0) throw new Error('pid inválido / invalid pid');
  const signal = ['TERM', 'KILL', 'STOP', 'CONT'].includes(args.signal) ? args.signal : 'TERM';
  const reason = typeof args.reason === 'string' ? args.reason.trim().slice(0, 200) : '';
  const confirm = args.confirm === true;

  const proc = await readProcProcess(pid);
  const command = `kill -${signal} ${pid}`;
  const entry = await pushHistory({
    id: makeId('act'), kind: 'action', ts: now(), pid, signal, reason,
    confirm, command, target: proc ? {name: proc.name, cmdline: proc.cmdline} : null
  });

  return {
    ok: true,
    confirmed: confirm,
    summary: confirm
      ? txt(language,
        `Acción autorizada registrada para PID ${pid} (${signal}). Ejecuta el comando sugerido.`,
        `Authorized action recorded for PID ${pid} (${signal}). Run the suggested command.`)
      : txt(language,
        `Acción NO ejecutada (confirm=false). Se devolvió el comando seguro para PID ${pid}.`,
        `Action NOT executed (confirm=false). Returned safe command for PID ${pid}.`),
    pid,
    signal,
    reason,
    process: proc,
    command,
    safeCommands: [
      `ps -o pid,ppid,pcpu,rss,stat,args -p ${pid}`,
      command
    ],
    historyId: entry.id
  };
}

async function rgHistory(args) {
  const language = langOf(args);
  const kind = ['all', 'snapshot', 'limit', 'action'].includes(args.kind) ? args.kind : 'all';
  const pid = args.pid == null ? null : Number(args.pid);
  const limit = clamp(args.limit, 1, 200, 30);
  if (args.clear === true) {
    await save(HISTORY_KEY, []);
    return {ok: true, cleared: true, count: 0, entries: [], summary: txt(language, 'Historial borrado.', 'History cleared.')};
  }
  let history = await load(HISTORY_KEY, []);
  if (kind !== 'all') history = history.filter(e => e.kind === kind);
  if (pid != null && Number.isInteger(pid)) history = history.filter(e => e.pid === pid || (Array.isArray(e.pids) && e.pids.includes(pid)));
  history = history.slice(0, limit);
  return {
    ok: true,
    count: history.length,
    summary: txt(language, `${history.length} entrada(s) de historial.`, `${history.length} history entrie(s).`),
    entries: history
  };
}

const TOOLS = {
  rg_status: rgStatus,
  rg_set_limit: rgSetLimit,
  rg_get_limits: rgGetLimits,
  rg_kill: rgKill,
  rg_history: rgHistory
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mcp_call') return;
  const {name, args, callId} = msg;
  const fn = TOOLS[name];
  const done = (payload) => {
    try { sendResponse({type: 'mcp_result', callId, ...payload}); } catch (_) {}
  };
  if (!fn) {
    done({ok: false, error: `Unknown tool: ${String(name)}`});
    return true;
  }
  Promise.resolve()
    .then(() => fn(args || {}))
    .then((result) => done({ok: true, result}))
    .catch((error) => done({ok: false, error: String(error && error.message ? error.message : error)}));
  return true;
});
