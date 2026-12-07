---
id: handoff-toolkit
name: Handoff Toolkit
description: "ES: Kit offline unificado de handoff. Úsalo para generar un bloque Markdown portable para continuar una sesión en otro agente, y para preparar manifiestos/comandos seguros (rsync/ssh/tar) de migración entre teléfono y VPS sin ejecutar transferencias automáticamente. EN: Unified offline handoff toolkit. Use it to generate a portable Markdown block to continue a session in another agent, and to prepare safe migration manifests/commands (rsync/ssh/tar) between phone and VPS without executing transfers automatically."
---

# Handoff Toolkit

ES: Unifica el handoff de contexto (entre agentes) y el handoff de proyecto (entre dispositivos/VPS). Mantiene las mismas capacidades.
EN: Unifies context handoff (between agents) and project handoff (between devices/VPS). Keeps the same capabilities.

## Qué incluye / What's included

- **Session Handoff** (skill-only) — ver `session-handoff.md` + `session-handoff/plantilla.md`.
  - Genera un bloque Markdown portable para continuar en otro agente (OpenCode/Jarvis/Claude Code/Codex).
- **Handoff MCP** (`ho_pack`, `ho_send`, `ho_receive`, `ho_list`, `ho_sync`) — ver `migrar-sesion.md`.
  - Genera manifiestos y comandos seguros rsync/scp/ssh/tar para migrar/sincronizar con VPS. **No ejecuta comandos ni transfiere datos por sí mismo.**

## Reglas comunes / Common rules

- Offline/local. No red.
- No ejecutar acciones ni transferencias sin autorización explícita del usuario; mostrar comandos/plan primero.
- No exponer secretos (tokens, passwords, claves privadas, valores de env). Redactar como `[REDACTED]`.
- Para migración remota: revisar dry-run antes de ejecutar; evitar `--delete` por defecto.
- No inventar estado: si falta evidencia, marcar como “sin verificar / unverified”.
