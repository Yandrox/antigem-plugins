# File & Media Toolkit

- **ID / ID:** `file-media-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (3 tools)
- **Path / Ruta:** `file-media-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado para archivos/media: inspecciona/planifica/reporta ZIP/TAR/TAR.GZ de forma segura y reúne recetas locales (proot) para PDF, OCR offline y subsetting de fuentes.
- **EN:** Unified offline file/media toolkit: safely inspect/plan/report ZIP/TAR/TAR.GZ and includes local (proot) recipes for PDF, offline OCR and font subsetting.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `archive_list` | ES: Abre un ZIP, TAR o TAR.GZ local sin extraerlo y devuelve entradas (nombre, tipo, tamaño, fecha), resumen y hallazgos de seguridad con gravedad. EN: Open a local ZIP, TAR or TAR.GZ without extracting and return entries (name, type, size, date), a summary and security findings with severity. |
| `archive_plan` | ES: Propone comandos seguros de extracción a una carpeta elegida con política de sobrescritura; bloquea la extracción si hay entradas peligrosas. No ejecuta nada. EN: Propose safe extraction commands into a chosen folder with an overwrite policy; blocks extraction when dangerous entries exist. Executes nothing. |
| `archive_report` | ES: Genera un informe Markdown bilingüe con hallazgos de seguridad y entradas; previsualiza por defecto y puede escribir el .md. EN: Produce a bilingual Markdown report with security findings and entries; previews by default and can write the .md file. |

## Skills

- `skills/file-media-toolkit.md`
- `skills/font-subsetter.md`
- `skills/font-subsetter/comandos.md`
- `skills/ocr-offline-recipe.md`
- `skills/ocr-offline-recipe/recetas.md`
- `skills/pdf-toolkit.md`
- `skills/pdf-toolkit/recetas.md`
- `skills/zip-archive-explorer.md`
- `skills/zip-archive-explorer/seguridad.md`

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
