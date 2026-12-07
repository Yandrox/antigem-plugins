# Markdown Link Checker

- **ID / ID:** `markdown-link-checker`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (3 tools)
- **Path / Ruta:** `markdown-link-checker/`

## Description / Descripción

- **ES:** Recorre archivos Markdown locales y avisa de enlaces relativos, imágenes y anclas rotas, mayúsculas incorrectas y destinos inexistentes, con ruta y línea. Híbrido, offline y sin red.
- **EN:** Scans local Markdown files and reports broken relative links, images and anchors, wrong casing and missing targets, with path and line. Hybrid, offline and no network.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `mdlink_check` | ES: Comprueba todos los .md de una carpeta (o una lista de archivos): resuelve enlaces relativos, imágenes, definiciones de referencia y anclas, y devuelve hallazgos con archivo y línea. EN: Check all .md files in a directory (or a file list): resolve relative links, images, reference definitions and anchors, and return findings with file and line. |
| `mdlink_anchors` | ES: Lista las anclas de un archivo Markdown: encabezados convertidos a slug de GitHub y anclas HTML id/name, con su línea. EN: List anchors in a Markdown file: headings converted to GitHub slugs and HTML id/name anchors, with their line. |
| `mdlink_report` | ES: Genera un informe Markdown bilingüe con los enlaces rotos y avisos; previsualiza por defecto y puede escribir el .md. EN: Produce a bilingual Markdown report of broken links and warnings; previews by default and can write the .md file. |

## Skills

- `skills/markdown-link-checker.md`
- `skills/markdown-link-checker/enlaces.md`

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
