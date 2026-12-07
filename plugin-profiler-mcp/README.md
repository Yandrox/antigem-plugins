# Plugin Profiler

- **ID / ID:** `plugin-profiler-mcp`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (3 tools)
- **Path / Ruta:** `plugin-profiler-mcp/`

## Description / Descripción

- **ES:** Audita plugins de AntiGem (permisos, red, rutas sensibles, APIs peligrosas) y perfila su huella/CPU por muestreo; genera informe Markdown.
- **EN:** Audits AntiGem plugins (permissions, network, sensitive paths, dangerous APIs) and profiles footprint/CPU by sampling; generates a Markdown report.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `pp_audit` | ES: Auditoría estática offline de un plugin instalado (~/extensions/<id>) o ruta local: manifiesto, permisos declarados vs uso real, llamadas de red, APIs peligrosas, rutas sensibles y señales de ofuscación. EN: Offline static audit of an installed plugin (~/extensions/<id>) or local path: manifest, declared vs actual permissions, network calls, dangerous APIs, sensitive paths and obfuscation signals. |
| `pp_profile` | ES: Perfilado ligero de un plugin: huella en disco (archivos/bytes) y, si se dan PIDs/patrón, muestreo de CPU% por delta y RSS desde /proc. Guarda snapshot. EN: Lightweight plugin profiling: disk footprint (files/bytes) and, when PIDs/pattern are given, CPU% delta and RSS sampling from /proc. Stores snapshot. |
| `pp_report` | ES: Genera un informe Markdown con la última auditoría/perfil (o IDs indicados); puede guardarse en disco. EN: Generates a Markdown report from the latest audit/profile (or given IDs); can be saved to disk. |

## Skills

- `skills/auditar-plugins.md`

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
