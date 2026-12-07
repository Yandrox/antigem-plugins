# Prompt Regression

- **ID / ID:** `prompt-regression`
- **Version / Versión:** `1.0.2`
- **Type / Tipo:** MCP (3 tools)
- **Path / Ruta:** `prompt-regression/`

## Description / Descripción

- **ES:** Detecta deriva en las skills guardando casos entrada→salida con aserciones de formato, idioma, herramienta y longitud.
- **EN:** Detect skill drift by storing input→output cases with assertions for format, language, tool choice and length.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `case_record` | ES: Guarda un caso de prueba de una skill (entrada + salida esperada con aserciones) en almacenamiento local; opcionalmente lo exporta a un JSON. No ejecuta el caso: solo lo registra. EN: Store a skill test case (input + expected output with assertions) in local storage; optionally export it to JSON. It does not run the case: it only records it. |
| `case_check` | ES: Compara la salida real de una skill con un caso guardado y detecta deriva por categoría: formato, idioma, herramienta elegida o longitud. La salida real la produce el modelo siguiendo la skill; esta tool solo la evalúa. EN: Compare a skill's real output against a stored case and report drift by category: format, language, tool choice or length. The real output is produced by the model following the skill; this tool only evaluates it. |
| `case_report` | ES: Reúne las últimas comprobaciones y genera un informe Markdown de deriva agrupado por skill y categoría. No vuelve a ejecutar casos. EN: Gather the latest checks and produce a Markdown drift report grouped by skill and category. It does not replay cases. |

## Skills

- `skills/prompt-regression.md`
- `skills/prompt-regression/casos.md`
- `skills/prompt-regression/deriva.md`
- `skills/prompt-regression/ejecucion.md`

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
