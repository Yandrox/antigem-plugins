# Handoff Toolkit

- **ID / ID:** `handoff-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (5 tools)
- **Path / Ruta:** `handoff-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado de handoff: genera un bloque Markdown portable para continuar una sesión en otro agente y empaqueta/migra proyectos entre teléfono y servidor remoto (VPS) con comandos seguros (rsync/ssh/tar), manifiestos y tracking. No ejecuta transferencias por sí mismo.
- **EN:** Unified offline handoff toolkit: generate a portable Markdown block to continue a session in another agent and package/migrate projects between phone and a remote server (VPS) with safe commands (rsync/ssh/tar), manifests and tracking. It does not execute transfers by itself.

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `ho_pack` | ES: Crea un manifiesto de handoff para un proyecto (archivos, excludes, checksum opcional) y genera comandos tar/rsync para empaquetarlo. No ejecuta comandos. EN: Creates a handoff manifest for a project (files, excludes, optional checksum) and generates tar/rsync commands to pack it. Does not run commands. |
| `ho_send` | ES: Genera comando seguro rsync/scp para enviar un paquete o carpeta a un servidor remoto configurado. Registra la sesión. No ejecuta comandos. EN: Generates a safe rsync/scp command to send a package or folder to a configured remote server. Records the session. Does not run commands. |
| `ho_receive` | ES: Genera comando seguro para traer un paquete/carpeta desde un servidor remoto y (opcional) restaurar con tar. No ejecuta comandos. EN: Generates a safe command to fetch a package/folder from a remote server and (optionally) restore with tar. Does not run commands. |
| `ho_list` | ES: Lista sesiones/manifiestos de handoff guardados localmente. EN: Lists locally stored handoff sessions/manifests. |
| `ho_sync` | ES: Genera comandos rsync bidireccionales (push/pull) entre carpeta local y remota, con excludes seguros. No ejecuta comandos. EN: Generates bidirectional rsync commands (push/pull) between local and remote folder, with safe excludes. Does not run commands. |

## Skills

- `skills/handoff-toolkit.md`
- `skills/migrar-sesion.md`
- `skills/session-handoff.md`
- `skills/session-handoff/plantilla.md`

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
