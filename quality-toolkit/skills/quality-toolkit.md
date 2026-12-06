---
id: quality-toolkit
name: Quality Toolkit
description: "ES: Kit offline unificado de calidad para plugins/MCP de AntiGem. Úsalo para validar/reparar repos (manifest/skills/índice/README), generar reportes de solapamiento/unificación (sin fusionar/borrar), diagnosticar salud MCP local, hacer lint de skills, y consultar guías de upgrade y diseño de schemas MCP. EN: Unified offline quality toolkit for AntiGem plugins/MCP. Use it to validate/repair repos (manifest/skills/index/README), generate overlap/unification reports (no merge/delete), diagnose local MCP health, lint skills, and consult upgrade and MCP schema-design guides."
---

# Quality Toolkit / Kit de calidad unificado

ES: Este plugin unifica herramientas/skills de calidad que antes estaban separadas. Mantiene las mismas tools y flujos; elige la capacidad por tarea.
EN: This plugin unifies quality tools/skills that used to be separate. It keeps the same tools and workflows; pick the capability by task.

## Qué incluye / What's included

- **Plugin Doctor** (`doctor_validate`, `doctor_fix_index`, `doctor_unification_report`, `doctor_generate_readme`) — ver `publicar-plugin.md`.
- **MCP Health Check** (`mcp_health`) — ver `mcp-health-check.md`.
- **Skill Linter** (`lint_skills`) — ver `skill-linter.md`.
- **Plugin Upgrade Advisor** (skill/guía) — ver `plugin-upgrade-advisor.md`.
- **MCP Schema Designer** (skill/guía) — ver `mcp-schemas.md`.

## Reglas comunes / Common rules

- Offline/local. No red.
- No fusiona ni borra plugins automáticamente: los reportes de unificación son solo sugerencias.
- Antes de publicar: `doctor_validate` → corregir → `doctor_fix_index` (dry_run primero) → `doctor_generate_readme` (dry_run primero) → `doctor_validate` debe quedar OK.
- Sube `version` en `manifest.json` y `antigem-plugins.json` en el mismo cambio.
