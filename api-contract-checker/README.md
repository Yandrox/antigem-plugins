# API Contract Checker

- **ID / ID:** `api-contract-checker`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (4 tools)
- **Path / Ruta:** `api-contract-checker/`

## Description / Descripción

- **ES:** Detecta deriva entre contratos OpenAPI/Swagger/JSON Schema locales y el código: compara versiones, extrae rutas y campos y genera un informe Markdown, sin llamar a la API. Híbrido y offline.
- **EN:** Detect drift between local OpenAPI/Swagger/JSON Schema contracts and code: compares versions, extracts routes and fields and produces a Markdown report, without calling the API. Hybrid and offline.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `contract_parse` | ES: Carga un contrato OpenAPI 3, Swagger 2 o JSON Schema local, resuelve $ref internos y devuelve operaciones, parámetros, campos de petición/respuesta y esquemas aplanados. EN: Load a local OpenAPI 3, Swagger 2 or JSON Schema contract, resolve internal $ref and return operations, parameters, request/response fields and flattened schemas. |
| `contract_diff` | ES: Compara dos contratos locales y clasifica cambios como ruptura, aviso o nota: operaciones, parámetros, campos y tipos. EN: Compare two local contracts and classify changes as breaking, warning or info: operations, parameters, fields and types. |
| `contract_scan` | ES: Analiza archivos de código locales en busca de rutas y campos, los compara con el contrato y devuelve hallazgos de deriva (heurístico, sin AST). EN: Scan local code files for routes and fields, compare them with the contract and return drift findings (heuristic, no AST). |
| `contract_report` | ES: Genera un informe Markdown bilingüe con la comparación de versiones y/o la deriva del código; previsualiza por defecto y puede escribir el .md. EN: Produce a bilingual Markdown report with the version diff and/or code drift; previews by default and can write the .md file. |

## Skills

- `skills/api-contract-checker.md`
- `skills/api-contract-checker/contratos.md`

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
