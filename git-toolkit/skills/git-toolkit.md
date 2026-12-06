---
id: git-toolkit
name: Git Toolkit
description: "ES: Kit Git offline unificado. Úsalo para: preparar Conventional Commits (con scopes del repo), decidir patch/minor/major, checklist de merge (tests, versión en dos sitios, índice actualizado), generar CHANGELOG.md desde git log, y mediar conflictos de merge (código/JSON/YAML/Markdown/lockfiles) con pasos y verificación. EN: Unified offline Git toolkit. Use it for Conventional Commits (with repo scopes), patch/minor/major decisions, merge checklists (tests, version in two places, index updated), CHANGELOG.md generation from git log, and merge conflict mediation (code/JSON/YAML/Markdown/lockfiles) with steps and verification."
---

# Git Toolkit / Kit Git unificado

ES: Este plugin unifica skills Git que antes estaban separadas. Mantiene los mismos flujos; elige la capacidad por tarea.
EN: This plugin unifies Git skills that used to be separate. It keeps the same workflows; pick the capability by task.

## Qué incluye / What's included

- **Git Hygiene** (`git-hygiene.md`) — Conventional Commits, version bump, merge checklist, changelog.
- **Git Conflict Mediator** (`git-conflict-mediator.md`) — clasificación de conflictos, explicación por sección, estrategia y verificación.

## Reglas comunes / Common rules

- Offline/local. No red.
- Nunca hace `git push` ni resuelve conflictos automáticamente; muestra comandos/patches y pide confirmación cuando aplique.
- Antes de merge/release: tests pasan, versión actualizada en ambos sitios (`manifest.json` y `antigem-plugins.json`), índice/README coherentes.
- Para conflictos: conserva ambos lados cuando haya duda; no borres marcadores sin entender la intención; verifica con tests/build.
