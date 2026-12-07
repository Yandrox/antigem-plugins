# CI Bridge

- **ID / ID:** `ci-bridge-mcp`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (4 tools)
- **Path / Ruta:** `ci-bridge-mcp/`

## Description / Descripción

- **ES:** Orquesta pipelines CI/CD (GitHub Actions/GitLab CI) generando comandos/API requests seguros, tracking y descarga de artefactos; sin ejecutar ni exponer tokens.
- **EN:** Orchestrates CI/CD pipelines (GitHub Actions/GitLab CI) by generating safe commands/API requests, tracking and artifact downloads; without executing or exposing tokens.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `cb_trigger` | ES: Prepara un disparo de pipeline (GitHub Actions workflow_dispatch o GitLab trigger/pipeline) y genera comandos seguros (gh/curl). No ejecuta ni guarda tokens en claro. EN: Prepares a pipeline trigger (GitHub Actions workflow_dispatch or GitLab trigger/pipeline) and generates safe commands (gh/curl). Does not execute or store tokens in plain text. |
| `cb_status` | ES: Genera comando/API request para consultar estado de un pipeline/run (por ID/URL o registro guardado). No ejecuta. EN: Generates command/API request to check pipeline/run status (by ID/URL or saved record). Does not execute. |
| `cb_download` | ES: Genera comando seguro para descargar artefactos de un run/pipeline a una ruta local (~/ o /sdcard/). No ejecuta. EN: Generates a safe command to download run/pipeline artifacts to a local path (~/ or /sdcard/). Does not execute. |
| `cb_list` | ES: Lista pipelines/runs registrados localmente (sin tokens). EN: Lists locally tracked pipelines/runs (no tokens). |

## Skills

- `skills/puente-ci.md`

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
