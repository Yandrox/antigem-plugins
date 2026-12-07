# Resource Governor

- **ID / ID:** `resource-governor-mcp`
- **Version / Versión:** `1.1.0`
- **Type / Tipo:** MCP (5 tools)
- **Path / Ruta:** `resource-governor-mcp/`

## Description / Descripción

- **ES:** Monitoriza CPU, memoria y batería y gestiona límites/políticas para procesos lanzados por el agente; muestrea CPU% por delta y genera comandos seguros (nice/cpulimit/kill).
- **EN:** Monitor CPU, memory and battery and manage limits/policies for agent-launched processes; samples CPU% by delta and produces safe commands (nice/cpulimit/kill).

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `rg_status` | ES: Devuelve estado de recursos (carga, memoria, batería si disponible) y procesos por PID/patrón. Muestrea CPU% por delta (dos lecturas de /proc) y guarda snapshot en historial. EN: Returns resource status (load, memory, battery when available) and processes by PID/pattern. Samples CPU% by delta (two /proc reads) and stores snapshot in history. |
| `rg_set_limit` | ES: Registra un límite/política para un PID o patrón de comando (CPU %, RSS MB, acción y nice). No ejecuta cambios por sí mismo: devuelve los comandos seguros a aplicar y guarda la política. EN: Registers a limit/policy for a PID or command pattern (CPU %, RSS MB, action and nice). It does not apply changes by itself: returns safe commands to apply and stores the policy. |
| `rg_get_limits` | ES: Lista los límites/políticas registrados, con opción de filtrar por PID, patrón o solo activos. EN: Lists registered limits/policies, with optional filtering by PID, pattern or enabled only. |
| `rg_kill` | ES: Genera y registra una acción de terminación/pausa/reanudación para un PID. No ejecuta la señal directamente: devuelve el comando seguro; usa confirm:true solo cuando el usuario haya autorizado actuar sobre ese PID. EN: Generates and records a terminate/pause/resume action for a PID. It does not send the signal directly: returns the safe command; use confirm:true only when the user authorized acting on that PID. |
| `rg_history` | ES: Devuelve el historial de snapshots y acciones (límites, evaluaciones, kills) para auditoría. EN: Returns history of snapshots and actions (limits, evaluations, kills) for auditing. |

## Skills

- `skills/gobernar-recursos.md`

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
