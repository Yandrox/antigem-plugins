# Long Run Guard

- **ID / ID:** `long-run-guard`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (7 tools)
- **Path / Ruta:** `long-run-guard/`

## Description / Descripción

- **ES:** Mitiga cortes por timeout (~90s) en AntiGem con checkpoints y trabajo por tramos: guarda progreso, permite reanudar y guía al agente para evitar respuestas largas en silencio. Offline.
- **EN:** Mitigates AntiGem ~90s timeout cuts with chunked work and checkpoints: saves progress, enables resume, and guides the agent to avoid long silent responses. Offline.

## Permissions / Permisos

- Permissions / Permisos: storage

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `lr_start` | ES: Crea una tarea de ejecución larga con pasos y límite de tramo (chunk) para evitar timeouts; guarda estado local. EN: Creates a long-run task with steps and a chunk limit to avoid timeouts; stores local state. |
| `lr_checkpoint` | ES: Guarda un checkpoint de progreso (hecho/siguiente/artefactos/notas) para reanudar tras un corte. EN: Saves a progress checkpoint (done/next/artifacts/notes) to resume after a cut. |
| `lr_heartbeat` | ES: Registra una señal rápida de vida/progreso para una tarea activa (sin cambiar estado). EN: Records a quick alive/progress signal for an active task (without changing status). |
| `lr_status` | ES: Devuelve el estado actual de una tarea guardada. EN: Returns the current state of a saved task. |
| `lr_resume` | ES: Genera un bloque compacto de reanudación (objetivo, hecho, siguiente, artefactos) para continuar tras timeout/corte. EN: Builds a compact resume block (goal, done, next, artifacts) to continue after timeout/cut. |
| `lr_list` | ES: Lista tareas guardadas (activas primero) para recuperar contexto tras un corte. EN: Lists saved tasks (active first) to recover context after a cut. |
| `lr_complete` | ES: Marca una tarea como completada (o cancelada) con resumen final. EN: Marks a task as completed (or cancelled) with a final summary. |

## Skills

- `skills/long-run-guard.md`
- `skills/long-run-guard/playbook.md`

## Usage / Uso

- Install/enable the plugin in AntiGem, then call its MCP tools from an agent that has this plugin available. / Instala/habilita el plugin en AntiGem y llama sus tools MCP desde un agente que lo tenga disponible.
- Validate inputs and review results before applying destructive or remote actions. / Valida entradas y revisa resultados antes de aplicar acciones destructivas o remotas.

## Notes / Notas

- Offline-first; no secrets/credentials should be committed. / Offline-first; no se deben commitear secretos/credenciales.
- Catalog source of truth: `antigem-plugins.json` + this plugin's `manifest.json`. / Fuente de verdad del catálogo: `antigem-plugins.json` + el `manifest.json` del plugin.

## Validation / Validación

```bash
python3 scripts/validate_repo.py
```
