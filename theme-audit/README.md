# Theme Audit

- **ID / ID:** `theme-audit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (1 tools)
- **Path / Ruta:** `theme-audit/`

## Description / Descripción

- **ES:** Auditoría offline de contraste WCAG de temas de AntiGem: calcula el ratio de cada par texto/fondo (interfaz, código, editor y terminal), marca fallos AA/AAA y propone un theme_update concreto para el tema claro y el oscuro. Solo lectura.
- **EN:** Offline WCAG contrast audit for AntiGem themes: computes the ratio of every text/background pair (UI, code, editor and terminal), flags AA/AAA failures and proposes a concrete theme_update for the light and dark themes. Read-only.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `audit_theme` | ES: Audita el contraste WCAG de uno o varios temas de AntiGem. Pasa el resultado de theme_get / theme_export en `theme`, `themes` o `json` (o una ruta local a un JSON en `path`); opcionalmente pasa theme_tokens en `tokens` para distinguir seeds de colores derivados. Calcula el ratio de cada par texto/fondo, clasifica errores y avisos, y devuelve un mapa `colors` listo para theme_update. NUNCA modifica temas ni archivos. EN: Audits WCAG contrast of one or more AntiGem themes. Pass the result of theme_get / theme_export in `theme`, `themes` or `json` (or a local JSON path in `path`); optionally pass theme_tokens in `tokens` to distinguish seeds from derived colors. Computes every text/background ratio, classifies errors and warnings, and returns a `colors` map ready for theme_update. NEVER modifies themes or files. |

## Skills

- `skills/theme-audit.md`
- `skills/theme-audit/contraste.md`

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
