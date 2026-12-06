---
id: storage-toolkit
name: Storage Toolkit
description: "ES: Kit offline unificado de almacenamiento y configuración en AntiGem. Úsalo para escanear duplicados/restos y generar planes revisables (sin borrar nada), y para crear snapshots, diffs y restauraciones selectivas de configuración. EN: Unified offline storage & config toolkit for AntiGem. Use it to scan duplicates/leftovers and generate reviewable plans (no deletion), and to create config snapshots, diffs and selective restores."
---

# Storage Toolkit / Kit de almacenamiento y configuración

ES: Este plugin unifica herramientas que antes estaban separadas. Mantiene las mismas tools y flujos; elige la capacidad por tarea.
EN: This plugin unifies tools that used to be separate. It keeps the same tools and workflows; pick the capability by task.

## Qué incluye / What's included

- **Storage Cleaner** (`storage_scan`, `storage_plan`, `storage_report`) — ver `limpieza-segura.md`.
- **Config Backup & Diff** (`config_snapshot`, `config_diff`, `config_restore`) — ver `respaldo-config.md`.

## Reglas comunes / Common rules

- Offline/local. No red.
- **No borra nada** automáticamente. `storage_plan` solo genera plan/comandos; ejecutar requiere revisión/confirmación del usuario.
- `config_restore` escribe solo cuando se solicita explícitamente (`dry_run`/flags según tool); conserva backups cuando aplique.
- Prefiere rutas dentro de `~/`, `/sdcard/` o `/data/` permitidas; nunca uses rutas ambiguas.
