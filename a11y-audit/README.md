# A11y Audit

- **ID / ID:** `a11y-audit`
- **Version / Versión:** `1.0.2`
- **Type / Tipo:** MCP (3 tools)
- **Path / Ruta:** `a11y-audit/`

## Description / Descripción

- **ES:** Audita accesibilidad de mini apps y WebViews: contraste, zonas táctiles, ARIA, alt, foco y nombres; genera informe y correcciones.
- **EN:** Audit mini apps and WebViews for accessibility: contrast, tap targets, ARIA, alt, focus and names; generate report and fixes.

## Permissions / Permisos

- Sensitive / Sensible: scripting, tabs, activeTab, debugger, host_permissions:<all_urls>, content_scripts
- Permissions / Permisos: storage, scripting, tabs, activeTab, debugger, antigemFiles
- Use only when needed; review inputs/outputs and follow least-privilege. / Úsalo solo cuando haga falta; revisa entradas/salidas y aplica mínimo privilegio.

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `a11y_scan` | ES: Audita la pestaña activa, HTML en línea o un archivo HTML local; detecta contraste, zonas táctiles, ARIA, alt, foco y nombres. EN: Audit the active tab, inline HTML or a local HTML file; check contrast, tap targets, ARIA, alt, focus and names. |
| `a11y_fix_suggestions` | ES: Prioriza correcciones concretas para un escaneo, con fragmentos de código; puede guardarse en disco. EN: Prioritise concrete fixes for a scan, with code snippets; can be saved to disk. |
| `a11y_report` | ES: Genera un informe Markdown bilingüe con puntuación, hallazgos y correcciones; puede guardarse en disco. EN: Generate a bilingual Markdown report with score, findings and fixes; can be saved to disk. |

## Skills

- `skills/accesibilidad.md`
- `skills/accesibilidad/informes.md`
- `skills/accesibilidad/reglas.md`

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
