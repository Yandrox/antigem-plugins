---
name: Resolver dependencias / Dependency resolver
description: ES: Verifica dependencias de plugins/mini apps de AntiGem (manifest, permisos, binarios, versiones, conflictos) y sugiere instalación segura. EN: Checks AntiGem plugin/mini-app dependencies (manifest, permissions, binaries, versions, conflicts) and suggests safe installs.
---

# Resolver dependencias / Dependency resolver

## ES
1. `dr_check`: analiza una ruta (carpeta o `manifest.json`) de plugin o mini app. Detecta problemas de manifest/entry/worker, dependencias declaradas (`dependencies`/`peerDependencies`), binarios del sistema comunes (node/python/git/rg/adb/rsync/ssh/etc.) y colisiones de ID/versión con `compare_with`.
2. `dr_resolve`: genera un plan y comandos sugeridos (`pkg`/`npm`/`pip`) **sin ejecutar nada**. Pide confirmación al usuario antes de correr comandos; usa solo fuentes oficiales.
3. `dr_report`: crea informe Markdown; guarda con `output` + `dry_run:false`.

Notas: la verificación de paquetes npm/pip es offline (se marca como no verificable). El plugin no instala automáticamente.

## EN
1. `dr_check`: analyzes a plugin or mini app path (folder or `manifest.json`). It detects manifest/entry/worker issues, declared deps (`dependencies`/`peerDependencies`), common system binaries (node/python/git/rg/adb/rsync/ssh/etc.), and ID/version collisions via `compare_with`.
2. `dr_resolve`: produces a plan and suggested commands (`pkg`/`npm`/`pip`) **without executing anything**. Ask the user before running commands; use official sources only.
3. `dr_report`: creates a Markdown report; save with `output` + `dry_run:false`.

Notes: npm/pip package presence is not verified offline (marked unverifiable). This plugin never installs automatically.
