# Git Toolkit

- **ID / ID:** `git-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** Skills-only / Solo skills
- **Path / Ruta:** `git-toolkit/`

## Description / Descripción

- **ES:** Kit Git offline unificado: Conventional Commits con scopes del repo, decisión patch/minor/major, checklist de merge (tests, versión en dos sitios, índice actualizado), generación de CHANGELOG.md desde git log y mediación de conflictos (código/JSON/YAML/Markdown/lockfiles) con pasos y verificación. Nunca hace push ni decide automáticamente. Solo skills, sin red.
- **EN:** Unified offline Git toolkit: Conventional Commits with repo scopes, patch/minor/major decision, merge checklist (tests, version in two places, index updated), CHANGELOG.md generation from git log, and conflict mediation (code/JSON/YAML/Markdown/lockfiles) with steps and verification. Never pushes or decides automatically. Skills only, no network.

## Permissions / Permisos

- Permissions / Permisos: none / ninguno

## Skills

- `skills/git-conflict-mediator.md`
- `skills/git-conflict-mediator/estrategias.md`
- `skills/git-hygiene.md`
- `skills/git-hygiene/changelog.md`
- `skills/git-toolkit.md`

## Usage / Uso

- Install/enable the plugin in AntiGem and load/use its skills when relevant. / Instala/habilita el plugin en AntiGem y carga/usa sus skills cuando aplique.
- This plugin is guidance-only (no MCP tools). / Este plugin es solo de guía (sin tools MCP).

## Notes / Notas

- Offline-first; no secrets/credentials should be committed. / Offline-first; no se deben commitear secretos/credenciales.
- Catalog source of truth: `antigem-plugins.json` + this plugin's `manifest.json`. / Fuente de verdad del catálogo: `antigem-plugins.json` + el `manifest.json` del plugin.

## Validation / Validación

```bash
python3 scripts/validate_repo.py
```
