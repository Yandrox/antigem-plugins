# Task Scheduler Guide

- **ID / ID:** `task-scheduler-guide`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** Skills-only / Solo skills
- **Path / Ruta:** `task-scheduler-guide/`

## Description / Descripción

- **ES:** Guía offline para programar tareas en Android: compara cron en proot, Termux:Tasker, WorkManager y AlarmManager con sus límites (Doze, permisos, reinicio, batería) y entrega una opción viable con pasos de activación y prueba. Solo skills, sin red.
- **EN:** Offline guide to schedule tasks on Android: compares cron in proot, Termux:Tasker, WorkManager and AlarmManager with their limits (Doze, permissions, reboot, battery) and delivers a viable option with activation steps and a test. Skills only, no network.

## Permissions / Permisos

- Permissions / Permisos: none / ninguno

## Skills

- `skills/task-scheduler-guide.md`
- `skills/task-scheduler-guide/opciones.md`

## Usage / Uso

- Install/enable the plugin in AntiGem and load/use its skills when relevant. / Instala/habilita el plugin en AntiGem y carga/usa sus skills cuando aplique.
- This plugin is guidance-only (no MCP tools). / Este plugin es solo de guía (sin tools MCP).

## Notes / Notas

- Offline-first; no secrets/credentials should be committed. / Offline-first; no se deben commitear secretos/credenciales.
- Catalog source of truth: `antigem-plugins.json` + this plugin's `manifest.json`. / Fuente de verdad del catálogo: `antigem-plugins.json` + el `manifest.json` del plugin.

## Validation / Validación

```bash
python3 scripts/validate_repo.py
```
