# UI Test Toolkit

- **ID / ID:** `ui-test-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (9 tools)
- **Path / Ruta:** `ui-test-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado para pruebas UI: graba/reproduce flujos browser_mcp con aserciones y reportes, y graba/ejecuta/compara tests de mini apps con capturas.
- **EN:** Unified offline UI testing toolkit: record/replay browser_mcp flows with assertions and reports, and record/run/compare mini app tests with screenshots.

## Permissions / Permisos

- Sensitive / Sensible: activeTab, debugger, scripting, tabs, host_permissions:<all_urls>, content_scripts
- Permissions / Permisos: activeTab, antigemFiles, debugger, scripting, storage, tabs
- Use only when needed; review inputs/outputs and follow least-privilege. / Úsalo solo cuando haga falta; revisa entradas/salidas y aplica mínimo privilegio.

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `flow_save` | ES: Guarda un flujo reproducible a partir de pasos de browser_mcp: normaliza refs, redacta secretos y calcula un hash. EN: Save a reproducible flow from browser_mcp steps: normalise refs, redact secrets and compute a hash. |
| `flow_list` | ES: Lista los flujos guardados o devuelve uno completo por nombre. EN: List saved flows or return one in full by name. |
| `flow_check` | ES: Evalúa aserciones contra observaciones reales del navegador y guarda la ejecución. EN: Evaluate assertions against real browser observations and save the run. |
| `flow_compare` | ES: Compara dos capturas, dos conjuntos de observaciones o un flujo con su baseline. EN: Compare two screenshots, two observation sets or a flow against its baseline. |
| `flow_report` | ES: Genera un informe Markdown bilingüe con pasos, aserciones, capturas y veredicto. EN: Generate a bilingual Markdown report with steps, assertions, screenshots and verdict. |
| `test_record` | ES: Graba clics, escritura y teclas de la pestaña activa y guarda una prueba reutilizable. EN: Record clicks, typing and keys from the active tab and save a reusable test. |
| `test_run` | ES: Repite una prueba grabada o pasos en línea, valida el DOM y guarda el resultado con capturas. EN: Replay a recorded test or inline steps, assert DOM state and save the result with screenshots. |
| `test_compare` | ES: Compara capturas y estado DOM antes/después de una ejecución, entre dos ejecuciones o entre dos archivos. EN: Compare screenshots and DOM state before/after a run, across two runs or between two files. |
| `test_report` | ES: Genera un informe Markdown bilingüe de una ejecución con pasos, capturas y comparación. EN: Generate a bilingual Markdown report of a run with steps, screenshots and comparison. |

## Skills

- `skills/browser-flow-recorder.md`
- `skills/browser-flow-recorder/formato.md`
- `skills/tests-miniapp.md`
- `skills/tests-miniapp/informes.md`
- `skills/tests-miniapp/pasos.md`
- `skills/ui-test-toolkit.md`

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
