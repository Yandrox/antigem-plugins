# Notes Bridge

- **ID / ID:** `notes-bridge`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (5 tools)
- **Path / Ruta:** `notes-bridge/`

## Description / Descripción

- **ES:** Exporta e importa notas y listas de notes_mcp a Markdown local con frontmatter, búsqueda full-text y deduplicación; prepara un plan para aplicar con notes_update. Híbrido y offline.
- **EN:** Export and import notes_mcp notes and to-dos to local Markdown with frontmatter, full-text search and deduplication; prepares a plan to apply with notes_update. Hybrid and offline.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `notes_export` | ES: Exporta notas y listas de notes_mcp a Markdown con frontmatter en una carpeta local; calcula hash y devuelve un índice. La redacción no se aplica: revisa el contenido antes de guardarlo. EN: Export notes_mcp notes and to-do lists to Markdown with frontmatter in a local folder; computes hashes and returns an index. Preview by default. |
| `notes_import` | ES: Lee Markdown con frontmatter de una carpeta y compara con el inventario actual; devuelve un plan de llamadas notes_create/notes_update/notes_todo_* listo para aplicar. No modifica Notes. EN: Read frontmatter Markdown from a folder, compare with the current inventory and return a plan of notes_create/notes_update/notes_todo_* calls. Never writes to Notes. |
| `notes_search` | ES: Búsqueda full-text (o regex) sobre notas pasadas por el agente o sobre el Markdown exportado; devuelve fragmentos con la coincidencia. EN: Full-text (or regex) search over agent-provided notes or exported Markdown; returns matching snippets. |
| `notes_dedupe` | ES: Detecta notas duplicadas exactas y similares (Jaccard de tokens), sugiere cuál conservar y propone acciones para revisar. No elimina nada. EN: Detect exact and near-duplicate notes (token Jaccard), suggests which to keep and proposes actions for review. Deletes nothing. |
| `notes_report` | ES: Genera un informe Markdown bilingüe con operaciones, resumen, hallazgos y siguientes pasos; previsualiza por defecto y solo escribe con dry_run:false. EN: Generate a bilingual Markdown report with operations, summary, findings and next steps; previews by default and only writes with dry_run:false. |

## Skills

- `skills/notes-bridge.md`
- `skills/notes-bridge/formato.md`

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
