'use strict';

// Long Run Guard - local checkpoint store to mitigate AntiGem ~90s timeout cuts.
// No network, no commands, no file access. Stores only local task state in chrome.storage.

const KEY = 'lrg.tasks';
const MAX_TASKS = 50;

function now() { return Date.now(); }
function makeId() { return `lrg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }
function asText(v) { return v == null ? '' : String(v); }
function clamp(n, min, max, fb) { const v = Number(n); return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fb; }
function langOf(a) { return ['es', 'en', 'both'].includes(a && a.language) ? a.language : 'both'; }
function txt(l, es, en) { if (l === 'es') return es; if (l === 'en') return en; return `${es} / ${en}`; }
function err(es, en) { return new Error(`${es} / ${en}`); }

async function loadTasks() {
  const v = await chrome.storage.local.get(KEY);
  const list = v && Object.prototype.hasOwnProperty.call(v, KEY) ? v[KEY] : [];
  return Array.isArray(list) ? list : [];
}
async function saveTasks(list) { await chrome.storage.local.set({ [KEY]: list.slice(0, MAX_TASKS) }); }

function normStrArray(v, maxItems, maxLen) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const item of v) {
    const s = asText(item).trim();
    if (!s) continue;
    out.push(s.slice(0, maxLen));
    if (out.length >= maxItems) break;
  }
  return out;
}

function cleanTask(t) {
  return {
    id: asText(t.id),
    goal: asText(t.goal).slice(0, 500),
    context: asText(t.context).slice(0, 2000),
    steps: normStrArray(t.steps, 30, 300),
    done: normStrArray(t.done, 100, 400),
    next: asText(t.next).slice(0, 500),
    artifacts: normStrArray(t.artifacts, 50, 500),
    notes: asText(t.notes).slice(0, 2000),
    status: ['running', 'blocked', 'done', 'cancelled'].includes(t.status) ? t.status : 'running',
    percent: t.percent == null ? null : clamp(t.percent, 0, 100, 0),
    maxChunkSeconds: clamp(t.maxChunkSeconds, 10, 90, 45),
    createdAt: Number(t.createdAt) || now(),
    updatedAt: Number(t.updatedAt) || now(),
    heartbeatAt: Number(t.heartbeatAt) || Number(t.updatedAt) || now(),
    expiresAt: Number(t.expiresAt) || (now() + 72 * 3600 * 1000),
    lastMessage: asText(t.lastMessage).slice(0, 300)
  };
}

function isExpired(t) { return (Number(t.expiresAt) || 0) > 0 && Number(t.expiresAt) < now(); }
function isActive(t) { return !isExpired(t) && (t.status === 'running' || t.status === 'blocked'); }

async function getTaskOrThrow(taskId) {
  const id = asText(taskId).trim();
  if (!id) throw err('Falta task_id', 'Missing task_id');
  const tasks = await loadTasks();
  const idx = tasks.findIndex(t => t && t.id === id);
  if (idx < 0) throw err(`Tarea no encontrada: ${id}`, `Task not found: ${id}`);
  return { tasks, idx, task: cleanTask(tasks[idx]) };
}

function pickResumeTask(tasks) {
  const clean = tasks.map(cleanTask).filter(t => t.id);
  const active = clean.filter(isActive).sort((a, b) => b.updatedAt - a.updatedAt);
  if (active[0]) return active[0];
  const recent = clean.sort((a, b) => b.updatedAt - a.updatedAt);
  return recent[0] || null;
}

function taskSummary(t, l) {
  const expired = isExpired(t);
  const status = expired && isActive(t) ? 'expired' : t.status;
  return {
    task_id: t.id,
    goal: t.goal,
    status,
    percent: t.percent,
    next: t.next,
    done_count: t.done.length,
    artifacts_count: t.artifacts.length,
    max_chunk_seconds: t.maxChunkSeconds,
    updated_at: new Date(t.updatedAt).toISOString(),
    heartbeat_at: new Date(t.heartbeatAt).toISOString(),
    expires_at: new Date(t.expiresAt).toISOString(),
    hint: txt(l,
      `Trabaja en tramos de <=${t.maxChunkSeconds}s y guarda checkpoint al final de cada tramo.`,
      `Work in <=${t.maxChunkSeconds}s chunks and save a checkpoint at the end of each chunk.`)
  };
}

function resumeBlock(t, l) {
  const header = txt(l, 'Reanudar tarea', 'Resume task');
  const lines = [];
  lines.push(`# ${header}`);
  lines.push('');
  lines.push(`- task_id: ${t.id}`);
  lines.push(`- status: ${isExpired(t) && isActive(t) ? 'expired' : t.status}`);
  lines.push(`- goal: ${t.goal}`);
  if (t.context) lines.push(`- context: ${t.context}`);
  if (t.percent != null) lines.push(`- progress: ${t.percent}%`);
  lines.push(`- max_chunk_seconds: ${t.maxChunkSeconds}`);
  if (t.steps.length) {
    lines.push(`- steps:`);
    for (const s of t.steps.slice(0, 15)) lines.push(`  - ${s}`);
  }
  if (t.done.length) {
    lines.push(`- done:`);
    for (const d of t.done.slice(-15)) lines.push(`  - ${d}`);
  } else {
    lines.push(`- done: (${txt(l, 'ninguno aún', 'none yet')})`);
  }
  lines.push(`- next: ${t.next || txt(l, '(definir siguiente paso concreto)', '(define next concrete step)')}`);
  if (t.artifacts.length) {
    lines.push(`- artifacts:`);
    for (const a of t.artifacts.slice(-15)) lines.push(`  - ${a}`);
  }
  if (t.notes) lines.push(`- notes: ${t.notes}`);
  lines.push('');
  lines.push(txt(l,
    'Regla: no hagas tramos silenciosos >45s. Haz un paso pequeño, guarda lr_checkpoint y reporta progreso.',
    'Rule: no silent chunk >45s. Do one small step, save lr_checkpoint, and report progress.'));
  return lines.join('\n');
}

async function lrStart(args) {
  const l = langOf(args);
  const goal = asText(args.goal).trim();
  if (!goal) throw err('Falta goal', 'Missing goal');
  const maxChunkSeconds = clamp(args.max_chunk_seconds, 10, 90, 45);
  const ttlHours = clamp(args.ttl_hours, 1, 720, 72);
  const t = cleanTask({
    id: makeId(),
    goal,
    context: asText(args.context).trim(),
    steps: normStrArray(args.steps, 30, 300),
    done: [],
    next: normStrArray(args.steps, 30, 300)[0] || '',
    artifacts: [],
    notes: '',
    status: 'running',
    percent: 0,
    maxChunkSeconds,
    createdAt: now(),
    updatedAt: now(),
    heartbeatAt: now(),
    expiresAt: now() + ttlHours * 3600 * 1000,
    lastMessage: 'started'
  });
  const tasks = await loadTasks();
  tasks.unshift(t);
  await saveTasks(tasks);
  return {
    ok: true,
    task_id: t.id,
    status: t.status,
    max_chunk_seconds: t.maxChunkSeconds,
    expires_at: new Date(t.expiresAt).toISOString(),
    message: txt(l,
      'Tarea creada. Trabaja en tramos cortos y guarda checkpoint en cada tramo.',
      'Task created. Work in short chunks and save a checkpoint after each chunk.'),
    resume_hint: txt(l,
      'Si se corta la sesión, usa lr_resume para continuar.',
      'If the session is cut, use lr_resume to continue.'),
    task: taskSummary(t, l)
  };
}

async function lrCheckpoint(args) {
  const l = langOf(args);
  const { tasks, idx, task } = await getTaskOrThrow(args.task_id);
  const status = ['running', 'blocked', 'done', 'cancelled'].includes(args.status) ? args.status : null;
  if (!status) throw err('status inválido (running|blocked|done|cancelled)', 'Invalid status (running|blocked|done|cancelled)');
  const doneItems = normStrArray(args.done, 100, 400);
  const artifacts = normStrArray(args.artifacts, 50, 500);
  const next = asText(args.next).trim().slice(0, 500);
  const notes = asText(args.notes).trim().slice(0, 2000);
  const replaceDone = args.replace_done === true;

  const mergedDone = replaceDone ? doneItems : task.done.concat(doneItems).slice(-100);
  const mergedArtifacts = task.artifacts.concat(artifacts.filter(a => !task.artifacts.includes(a))).slice(-50);
  const updated = cleanTask({
    ...task,
    status,
    done: mergedDone,
    next: next || task.next,
    artifacts: mergedArtifacts,
    notes: notes || task.notes,
    percent: args.percent == null ? task.percent : clamp(args.percent, 0, 100, task.percent == null ? 0 : task.percent),
    updatedAt: now(),
    heartbeatAt: now(),
    lastMessage: 'checkpoint'
  });
  tasks[idx] = updated;
  // move to front
  tasks.splice(0, 0, tasks.splice(idx, 1)[0]);
  await saveTasks(tasks);
  return {
    ok: true,
    message: txt(l, 'Checkpoint guardado.', 'Checkpoint saved.'),
    task: taskSummary(updated, l),
    resume: resumeBlock(updated, l)
  };
}

async function lrHeartbeat(args) {
  const l = langOf(args);
  const { tasks, idx, task } = await getTaskOrThrow(args.task_id);
  const msg = asText(args.message).trim().slice(0, 300);
  const updated = cleanTask({
    ...task,
    percent: args.percent == null ? task.percent : clamp(args.percent, 0, 100, task.percent == null ? 0 : task.percent),
    heartbeatAt: now(),
    updatedAt: now(),
    lastMessage: msg || task.lastMessage || 'heartbeat'
  });
  tasks[idx] = updated;
  tasks.splice(0, 0, tasks.splice(idx, 1)[0]);
  await saveTasks(tasks);
  return {
    ok: true,
    message: txt(l, 'Heartbeat registrado.', 'Heartbeat recorded.'),
    task: taskSummary(updated, l),
    last_message: updated.lastMessage
  };
}

async function lrStatus(args) {
  const l = langOf(args);
  const { task } = await getTaskOrThrow(args.task_id);
  return { ok: true, task: taskSummary(task, l), details: {
    context: task.context,
    steps: task.steps,
    done: task.done,
    artifacts: task.artifacts,
    notes: task.notes,
    last_message: task.lastMessage
  } };
}

async function lrResume(args) {
  const l = langOf(args);
  const tasks = await loadTasks();
  let task = null;
  if (args && asText(args.task_id).trim()) {
    task = (await getTaskOrThrow(args.task_id)).task;
  } else {
    task = pickResumeTask(tasks);
  }
  if (!task) {
    return {
      ok: false,
      message: txt(l,
        'No hay tareas guardadas. Usa lr_start para comenzar una tarea con checkpoints.',
        'No saved tasks found. Use lr_start to begin a task with checkpoints.')
    };
  }
  return {
    ok: true,
    message: txt(l,
      'Contexto de reanudación listo. Continúa desde "next".',
      'Resume context ready. Continue from "next".'),
    task: taskSummary(task, l),
    resume: resumeBlock(task, l)
  };
}

async function lrList(args) {
  const l = langOf(args);
  const status = asText(args && args.status).trim() || 'active';
  const limit = clamp(args && args.limit, 1, 50, 10);
  const allowed = ['running', 'blocked', 'done', 'cancelled', 'active', 'all'];
  if (!allowed.includes(status)) throw err('status de filtro inválido', 'Invalid filter status');
  let tasks = (await loadTasks()).map(cleanTask);
  tasks = tasks.filter(t => {
    if (status === 'all') return true;
    if (status === 'active') return isActive(t);
    return t.status === status;
  });
  tasks.sort((a, b) => {
    const aa = isActive(a) ? 1 : 0;
    const bb = isActive(b) ? 1 : 0;
    if (bb !== aa) return bb - aa;
    return b.updatedAt - a.updatedAt;
  });
  return {
    ok: true,
    count: tasks.length,
    tasks: tasks.slice(0, limit).map(t => taskSummary(t, l))
  };
}

async function lrComplete(args) {
  const l = langOf(args);
  const { tasks, idx, task } = await getTaskOrThrow(args.task_id);
  const status = args.status === 'cancelled' ? 'cancelled' : 'done';
  const summary = asText(args.summary).trim().slice(0, 2000);
  const artifacts = normStrArray(args.artifacts, 50, 500);
  const updated = cleanTask({
    ...task,
    status,
    notes: summary ? (task.notes ? `${task.notes}\n\nSummary: ${summary}` : `Summary: ${summary}`) : task.notes,
    artifacts: task.artifacts.concat(artifacts.filter(a => !task.artifacts.includes(a))).slice(-50),
    next: status === 'done' ? '' : task.next,
    percent: status === 'done' ? 100 : task.percent,
    updatedAt: now(),
    heartbeatAt: now(),
    lastMessage: status
  });
  tasks[idx] = updated;
  tasks.splice(0, 0, tasks.splice(idx, 1)[0]);
  await saveTasks(tasks);
  return {
    ok: true,
    message: txt(l,
      status === 'done' ? 'Tarea completada.' : 'Tarea cancelada.',
      status === 'done' ? 'Task completed.' : 'Task cancelled.'),
    task: taskSummary(updated, l),
    resume: resumeBlock(updated, l)
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const args = message.args || {};
    switch (message.tool) {
      case 'lr_start': return await lrStart(args);
      case 'lr_checkpoint': return await lrCheckpoint(args);
      case 'lr_heartbeat': return await lrHeartbeat(args);
      case 'lr_status': return await lrStatus(args);
      case 'lr_resume': return await lrResume(args);
      case 'lr_list': return await lrList(args);
      case 'lr_complete': return await lrComplete(args);
      default: throw err(`Tool desconocida: ${message.tool}`, `Unknown tool: ${message.tool}`);
    }
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{ type: 'text', text: error && error.message ? error.message : String(error) }]
  }));
  return true;
});
