# Code Audit Toolkit

- **ID / ID:** `code-audit-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (2 tools)
- **Path / Ruta:** `code-audit-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado de auditoría de código: escaneo de secretos, auditoría de licencias, checklist de code review y traducción/normalización de stack traces.
- **EN:** Unified offline code audit toolkit: secret scanning, license auditing, code-review checklist and stack-trace translation/normalization.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `secrets_scan` | ES: Escanea un directorio local en busca de secretos filtrados: claves OpenAI/Google/GitHub/AWS, Slack, Stripe, Telegram, npm, JWTs, claves privadas, bearer tokens, credenciales en URLs y contraseñas en claro. Ignora .bak, lockfiles y ejemplos por defecto. Devuelve hallazgos con ruta:línea, confianza y valor redactado, más entradas sugeridas para .gitignore y pasos de rotación. NUNCA escribe ni modifica nada: es solo informe. EN: Scan a local directory for leaked secrets: OpenAI/Google/GitHub/AWS keys, Slack, Stripe, Telegram, npm, JWTs, private keys, bearer tokens, credentials in URLs and plaintext passwords. Skips .bak files, lockfiles and examples by default. Returns findings with file:line, confidence and redacted value, plus suggested .gitignore entries and rotation steps. NEVER writes or modifies anything: report only. |
| `license_scan` | ES: Escanea un directorio local en busca de licencias de terceros. Lee package.json, LICENSE/COPYING/NOTICE y cabeceras de código; marca licencias copyleft o restrictivas incompatibles con la licencia objetivo, componentes sin licencia y snippets con copyright o 'copied from' sin atribución. Genera un informe Markdown y, si se pide, escribe THIRD_PARTY_NOTICES.md. Solo lectura salvo la escritura opcional del informe; sin red. EN: Scan a local directory for third-party licences. Reads package.json, LICENSE/COPYING/NOTICE and code headers; flags copyleft or restrictive licences incompatible with the target licence, components with no licence, and snippets with copyright or 'copied from' markers but no attribution. Produces a Markdown report and optionally writes THIRD_PARTY_NOTICES.md. Read-only apart from the optional report write; offline. |

## Skills

- `skills/code-audit-toolkit.md`
- `skills/code-review.md`
- `skills/code-review/checklists/dart.md`
- `skills/code-review/checklists/javascript.md`
- `skills/code-review/checklists/kotlin.md`
- `skills/code-review/checklists/python.md`
- `skills/licencias.md`
- `skills/secretos.md`
- `skills/secretos/rotacion.md`
- `skills/stack-traces.md`
- `skills/stack-traces/mensajes-comunes.md`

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
