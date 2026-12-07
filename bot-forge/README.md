# Bot Forge

- **ID / ID:** `bot-forge`
- **Version / Versión:** `1.0.2`
- **Type / Tipo:** MCP (4 tools)
- **Path / Ruta:** `bot-forge/`

## Description / Descripción

- **ES:** Kit offline para diseñar, generar, auditar y documentar bots de Telegram y Discord. No envía mensajes ni usa tokens.
- **EN:** Offline toolkit to design, generate, audit and document Telegram and Discord bots. It sends no messages and uses no tokens.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `bot_command_spec` | ES: Convierte una especificación unificada de comandos en el texto de /setcommands de BotFather y en JSON de slash commands de Discord, con validación de nombres, longitudes y límites. No registra comandos ni contacta con las plataformas. EN: Convert a unified command specification into BotFather /setcommands text and Discord slash-command JSON, validating names, lengths and limits. It does not register commands or contact the platforms. |
| `bot_scaffold` | ES: Genera un proyecto base para un bot de Telegram o Discord con token por variable de entorno, manejo de errores y apagado limpio. Devuelve los archivos como texto y opcionalmente los escribe en disco. No instala dependencias. EN: Generate a starter project for a Telegram or Discord bot with env-var token, error handling and graceful shutdown. Returns files as text and optionally writes them to disk. It installs no dependencies. |
| `bot_audit` | ES: Audita código o configuración de un bot de Telegram/Discord en busca de token embebido, secretos en logs, falta de manejo de errores, intents privilegiados, permisos amplios y problemas de webhook. Devuelve hallazgos por severidad con correcciones. Es análisis estático, no ejecuta nada. EN: Audit Telegram/Discord bot code or config for embedded tokens, secrets in logs, missing error handling, privileged intents, broad permissions and webhook issues. Returns findings by severity with fixes. Static analysis only; it executes nothing. |
| `bot_reference` | ES: Devuelve una ficha bilingüe y offline sobre un tema de bots de Telegram o Discord: configuración, comandos, teclados, embeds, intents, permisos, webhooks, límites, seguridad, pruebas, despliegue o comparativa. Incluye checklist y errores comunes. EN: Return an offline bilingual reference card on a Telegram/Discord bot topic: setup, commands, keyboards, embeds, intents, permissions, webhooks, limits, security, testing, deployment or comparison. Includes a checklist and common mistakes. |

## Skills

- `skills/bots-telegram-discord.md`
- `skills/bots-telegram-discord/comandos.md`
- `skills/bots-telegram-discord/despliegue.md`
- `skills/bots-telegram-discord/seguridad.md`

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
