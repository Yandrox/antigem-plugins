# Data Workbench

- **ID / ID:** `data-workbench`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (4 tools)
- **Path / Ruta:** `data-workbench/`

## Description / Descripción

- **ES:** Kit offline unificado para datos/texto: inspecciona y transforma CSV/TSV con reglas declarativas, y prueba/explica regex (JS/PCRE) con casos y riesgos.
- **EN:** Unified offline data/text toolkit: inspect and transform CSV/TSV with declarative rules, and test/explain regex (JS/PCRE) with cases and risks.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles, storage

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `csv_inspect` | ES: Analiza un CSV/TSV local sin modificarlo: detecta codificación y BOM, delimita (auto, directiva sep=, coma, punto y coma, tabulador o barra), cuenta filas, columnas y líneas vacías, perfila columnas, detecta duplicados exactos, valores duplicados por clave, cabeceras repetidas o vacías, filas irregulares y riesgo de fórmulas de hoja de cálculo. Solo lectura. / EN: Analyze a local CSV/TSV without changing it: detect encoding and BOM, delimiter (auto, sep= directive, comma, semicolon, tab or pipe), count rows, columns and blank lines, profile columns, detect exact duplicates, duplicate values by key, repeated or empty headers, ragged rows and spreadsheet formula risk. Read-only. |
| `csv_transform` | ES: Aplica reglas declarativas a un CSV/TSV local en memoria (rename, drop, keep, trim, dedupe, filter, split, combine, drop_empty), devuelve operaciones, muestra y diff, y solo escribe con dry_run:false; puede escribir CSV/TSV y un JSON en paralelo y crea <destino>.bak antes de sobrescribir. / EN: Apply declarative rules to a local CSV/TSV in memory (rename, drop, keep, trim, dedupe, filter, split, combine, drop_empty), return operations, samples and a diff, and write only with dry_run:false; can write CSV/TSV and a JSON alongside, creating <target>.bak before overwriting. |
| `regex_explain` | ES: Valida un patrón y lo explica token a token; genera casos de prueba con acentos, ñ y falsos positivos, detecta riesgo de backtracking catastrófico y devuelve conversiones JS/PCRE/POSIX con banderas u/i sugeridas. No ejecuta el patrón contratextos arbitrarios. EN: Validate a pattern and explain it token by token; generate test cases with accents, ñ and false positives, flag catastrophic-backtracking risk and return JS/PCRE/POSIX conversions with suggested u/i flags. It does not run the pattern against arbitrary text. |
| `regex_test` | ES: Ejecuta un patrón contra muestras propias y contra los casos generados, indicando qué coincide, qué falla y qué falso positivo aparece. Omite la ejecución de patrones con riesgo alto de backtracking. EN: Run a pattern against your samples and the generated cases, reporting what matches, what fails and which false positive appears. Skips execution for high backtracking-risk patterns. |

## Skills

- `skills/csv-workbench.md`
- `skills/csv-workbench/reglas.md`
- `skills/data-workbench.md`
- `skills/regex.md`
- `skills/regex/riesgos.md`
- `skills/regex/sabores.md`
- `skills/regex/unicode.md`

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
