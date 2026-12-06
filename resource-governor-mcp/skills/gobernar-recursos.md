---
name: Gobernar recursos / Resource governance
description: ES: Monitoriza CPU, memoria y batería y gestiona límites/políticas para procesos lanzados por el agente; genera comandos seguros (nice/cpulimit/kill) y guarda historial. EN: Monitor CPU, memory and battery and manage limits/policies for agent-launched processes; produces safe commands (nice/cpulimit/kill) and keeps history.
---

# Gobernar recursos / Resource governance

## ES

Este plugin **no ejecuta señales ni cambia prioridades por sí mismo**. Mide, registra políticas y devuelve comandos seguros para que el agente los ejecute solo cuando el usuario lo autorice.

### Flujo recomendado
1. `rg_status` con `pids` (o después de registrar un límite) para capturar RAM, carga, batería (si sysfs es legible) y estado de procesos. Por defecto toma dos muestras y devuelve `cpuPct`/`cpuPctTotal` por delta (`sample_ms`, `sample_cpu`).
2. `rg_set_limit` para registrar una política (`max_cpu_pct`, `max_rss_mb`, `nice`, `action`). Devuelve comandos sugeridos (`ps`, `renice`, `cpulimit`, `kill`).
3. Si hay que actuar sobre un PID, confirma con el usuario y usa `rg_kill` con `confirm:true`; luego ejecuta el comando sugerido en la shell.
4. `rg_get_limits` y `rg_history` para auditar.

### Notas de plataforma (Android/AntiGem)
- Las métricas vienen de `/proc` y `/sys/class/power_supply` cuando están disponibles; en algunos dispositivos la batería no es legible.
- `cpulimit`/`cgroups` pueden no estar instalados; la herramienta lo detecta en el comando sugerido.
- Nunca uses PID de un proceso crítico del sistema sin confirmación explícita.

## EN

This plugin **does not send signals or change priorities by itself**. It measures, stores policies, and returns safe commands for the agent to run only with user authorization.

### Recommended flow
1. `rg_status` with `pids` (or after registering a limit) to capture RAM, load, battery (when sysfs is readable) and process state. By default it takes two samples and returns `cpuPct`/`cpuPctTotal` by delta (`sample_ms`, `sample_cpu`).
2. `rg_set_limit` to register a policy (`max_cpu_pct`, `max_rss_mb`, `nice`, `action`). It returns suggested commands (`ps`, `renice`, `cpulimit`, `kill`).
3. Before acting on a PID, get user confirmation and use `rg_kill` with `confirm:true`; then run the suggested command in the shell.
4. `rg_get_limits` and `rg_history` for auditing.

### Platform notes (Android/AntiGem)
- Metrics come from `/proc` and `/sys/class/power_supply` when available; battery may not be readable on some devices.
- `cpulimit`/`cgroups` may be missing; the suggested command reports that.
- Never act on a critical system PID without explicit confirmation.
