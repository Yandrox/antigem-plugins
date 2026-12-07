# Storage Toolkit

- **ID / ID:** `storage-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (6 tools)
- **Path / Ruta:** `storage-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado de almacenamiento y configuración: escanea duplicados/restos y genera planes revisables (sin borrar nada), y crea snapshots/diffs/restauraciones selectivas de configuración.
- **EN:** Unified offline storage & config toolkit: scan duplicates/leftovers and generate reviewable plans (no deletion), and create config snapshots/diffs/selective restores.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `storage_scan` | ES: Busca duplicados por tamaño y hash ligero, archivos grandes y restos de proyectos en ~/ y /sdcard; solo informa, no borra. EN: Find duplicates by size and light hash, large files and project leftovers in ~/ and /sdcard; report only, never deletes. |
| `storage_plan` | ES: Convierte el último escaneo en un plan con comandos rm revisables; no ejecuta ni borra nada. EN: Turn the latest scan into a plan with reviewable rm commands; nothing is executed or deleted. |
| `storage_report` | ES: Genera un informe Markdown bilingüe con escaneo y plan; puede guardarse en disco. EN: Generate a bilingual Markdown report with scan and plan; can be saved to disk. |
| `config_snapshot` | ES: Crea un snapshot JSON de skills, ajustes de MCP, temas accesibles, notas exportadas o archivos elegidos; puede guardarse en disco. EN: Create a JSON snapshot of skills, MCP settings, reachable themes, exported notes or chosen files; can be saved to disk. |
| `config_diff` | ES: Compara dos snapshots y devuelve archivos añadidos, eliminados y modificados con diff unificado; puede guardarse. EN: Compare two snapshots and return added, removed and modified files with a unified diff; can be saved. |
| `config_restore` | ES: Restaura archivos seleccionados desde un snapshot, con copia de seguridad opcional; requiere dry_run:false para escribir. EN: Restore selected files from a snapshot, with optional backup; requires dry_run:false to write. |

## Skills

- `skills/limpieza-segura.md`
- `skills/limpieza-segura/criterios.md`
- `skills/respaldo-config.md`
- `skills/respaldo-config/perfiles.md`
- `skills/respaldo-config/restauracion.md`
- `skills/storage-toolkit.md`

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
