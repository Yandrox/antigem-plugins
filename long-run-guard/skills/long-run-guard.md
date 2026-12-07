---
name: Long Run Guard
description: ES: Mitiga cortes por timeout (~90s) en AntiGem cuando una tarea tarda mucho. Úsala para dividir trabajo en tramos cortos, guardar checkpoints y reanudar tras un corte sin perder progreso. EN: Mitigates AntiGem ~90s timeout cuts on long tasks. Use it to chunk work, save checkpoints, and resume after a cut without losing progress.
---

# Long Run Guard / Guardia de tareas largas

> Nota / Note: Este plugin **mitiga** cortes por timeout (~90s); no cambia el timeout interno de AntiGem ni del proveedor. / This plugin **mitigates** ~90s timeout cuts; it does not change AntiGem/provider internal timeout.

## ES

### Cuándo usarla
- Tareas largas: refactors grandes, migraciones, auditorías, lotes de archivos, builds/tests largos.
- Cuando el agente puede quedarse “pensando” o ejecutando sin responder por mucho tiempo.
- Cuando ya hubo un corte y necesitas continuar.

### Regla principal (anti-90s)
- **No hagas tramos silenciosos >45s.** Objetivo: 15–45s por tramo.
- Cada tramo debe terminar con **progreso visible** (mensaje corto) + **checkpoint guardado**.
- Prefiere muchos pasos pequeños en vez de uno grande.

### Flujo recomendado
1. **Iniciar** (al comienzo):
   - Llama `lr_start` con `goal`, `steps` (cortos), `context` y `max_chunk_seconds` (default 45).
   - Responde al usuario con el plan en 3-6 bullets.
2. **Ejecutar por tramos**:
   - Haz solo el siguiente paso pequeño (1 lote de lecturas/edits/comandos).
   - Si un comando puede tardar mucho, divídelo; evita esperas largas sin salida.
   - Si hay que esperar por algo externo/largo, guarda checkpoint antes y explica el estado.
3. **Checkpoint al final de cada tramo**:
   - Llama `lr_checkpoint` con `task_id`, `status="running"`, `done`, `next`, `artifacts` (rutas) y `percent`.
   - Mensaje al usuario: qué se completó + qué sigue.
4. **Heartbeat opcional** (subpasos): `lr_heartbeat` si el tramo tiene varias mini-acciones.
5. **Bloqueado**: `lr_checkpoint` con `status="blocked"` y el motivo exacto + siguiente acción necesaria.
6. **Finalizar**: `lr_complete` (`done` o `cancelled`) con resumen y artefactos.

### Si hubo corte / “continúa”
- Llama `lr_resume` (o `lr_list` si no sabes el id).
- Usa el bloque devuelto como fuente de verdad.
- Continúa desde `next` en tramos pequeños y vuelve a hacer checkpoint.

### Seguridad / higiene
- No guardes secretos en `notes/context/artifacts`: redacta `[REDACTED]`.
- No inventes progreso; checkpoint solo con evidencia (archivos/cmds/resultados).
- No ejecutes acciones destructivas sin autorización explícita del usuario.

## EN

### When to use
- Long tasks: large refactors, migrations, audits, file batches, long builds/tests.
- When the agent may go “silent” while thinking/running for too long.
- When a cut already happened and you need to continue.

### Main rule (anti-90s)
- **No silent chunk >45s.** Target: 15–45s per chunk.
- Every chunk ends with **visible progress** (short message) + **saved checkpoint**.
- Prefer many small steps over one big step.

### Recommended flow
1. **Start**: call `lr_start` with `goal`, short `steps`, `context`, `max_chunk_seconds` (default 45). Reply with a short plan.
2. **Work in chunks**: do only the next small step (one batch of reads/edits/commands). Split long commands; avoid long waits without output.
3. **Checkpoint each chunk**: call `lr_checkpoint` with `task_id`, `status="running"`, `done`, `next`, `artifacts` (paths), `percent`. Report what finished + what’s next.
4. **Optional heartbeat**: `lr_heartbeat` for mini-progress inside a chunk.
5. **Blocked**: `lr_checkpoint` with `status="blocked"`, exact reason, and needed next action.
6. **Finish**: `lr_complete` (`done` or `cancelled`) with summary/artifacts.

### If cut / “continue”
- Call `lr_resume` (or `lr_list` if id unknown), use returned block as source of truth, continue from `next` in small chunks.

### Safety
- No secrets in notes/context/artifacts; redact `[REDACTED]`.
- No fake progress; checkpoint only with evidence.
- No destructive actions without explicit user authorization.
