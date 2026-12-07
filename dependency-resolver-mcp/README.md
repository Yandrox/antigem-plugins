# Dependency Resolver

- **ID / ID:** `dependency-resolver-mcp`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (3 tools)
- **Path / Ruta:** `dependency-resolver-mcp/`

## Description / Descripción

- **ES:** Verifica dependencias de plugins/mini apps de AntiGem (manifest, permisos, binarios, versiones, conflictos) y sugiere instalación segura.
- **EN:** Checks AntiGem plugin/mini-app dependencies (manifest, permissions, binaries, versions, conflicts) and suggests safe installs.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `dr_check` | ES: Analiza un plugin/mini app (ruta o ID) y detecta dependencias faltantes/conflictos: manifest, permisos, herramientas del sistema (node/python/git/rg/adb/etc.), dependencias declaradas y colisiones de ID/versión. EN: Analyzes a plugin/mini app (path or ID) and detects missing deps/conflicts: manifest, permissions, system tools (node/python/git/rg/adb/etc.), declared deps, and ID/version collisions. |
| `dr_resolve` | ES: Propone plan de resolución para dependencias faltantes (comandos pkg/npm/pip) sin ejecutar nada. Confirma antes de ejecutar; solo fuentes oficiales. EN: Proposes a resolution plan for missing deps (pkg/npm/pip commands) without executing anything. Confirm before running; official sources only. |
| `dr_report` | ES: Genera informe Markdown del último chequeo/resolución; puede guardarse. EN: Generates a Markdown report of the latest check/resolution; can be saved. |

## Skills

- `skills/resolver-dependencias.md`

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
