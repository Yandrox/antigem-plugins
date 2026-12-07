# Contributing / Contribuir

Thanks for helping improve the AntiGem plugin catalog. / Gracias por ayudar a mejorar el catálogo de plugins de AntiGem.

## Before you start / Antes de empezar

- Read [`README.md`](./README.md) and [`SECURITY.md`](./SECURITY.md).
- Keep changes focused and reviewable. For risky/destructive behavior, get explicit user authorization and prefer dry-run defaults.
- Never commit secrets (tokens, passwords, private keys, real credentials).

## Add or update a plugin / Agregar o actualizar un plugin

Each plugin lives in its own folder and is listed in [`antigem-plugins.json`](./antigem-plugins.json).

Minimum structure:

```text
my-plugin/
├── manifest.json
├── icon.svg
├── worker.js          # required when the plugin exposes mcp_tools
└── skills/            # optional
```

Manifest checklist (`manifest.json`):

- `manifest_version`: `3`
- `id`: kebab-case, matches folder/index id (e.g. `my-plugin`)
- `name`, `version`, `description`
- `description` is bilingual when possible: `ES: ... / EN: ...`
- `icon`: `icon.svg` (present)
- `background.service_worker`: `worker.js` when MCP tools exist
- `mcp_tools[]`: each tool has `name`, `description`, and `inputSchema` (`type: "object"`)
- request only needed permissions (`antigemFiles`, `storage`, `debugger`, etc.)

When publishing changes:

- bump `version` in `manifest.json`
- update the matching entry in `antigem-plugins.json` (id/name/path/description/tags/version as used by the catalog)
- update `README.md` and `docs/README.es.md` so the table matches the index
- update `assets/badges/plugins.svg` count if plugin count changes

## Unification convention / Convención de unificación

When merging overlapping plugins (only with explicit authorization):

- preserve existing functionality (tools, skills, recipes, safety defaults)
- prefer one unified plugin ID/name; keep tool names stable when possible
- merge manifests/permissions/docs; use a dispatcher worker + `lib/*` when combining MCP plugins
- delete the old loose plugin folders that were unified
- update `antigem-plugins.json`, both READMEs, and the plugins badge
- update `quality-toolkit` unification heuristics if needed
- sync local copies under `~/extension-projects/` when applicable (no runtime install/uninstall unless requested)

## Versioning & releases / Versionado y releases

- Each plugin keeps its own SemVer-like `version` in `manifest.json`.
- When a plugin changes, bump its `version` and update its entry in `antigem-plugins.json` (and regenerate/sync READMEs as needed).
- Keep `CHANGELOG.md` updated under `[Unreleased]` (or add a dated milestone section for catalog-wide maintenance).
- GitHub Releases are optional but recommended for catalog milestones; `.github/release.yml` defines release-note categories.

## Validation / Validación

Run before opening a PR:

```bash
python3 scripts/validate_repo.py
```

This validates index/manifest consistency, required files, tool schemas, JS syntax (`node --check`), README/badge sync, and plugin links. The same checks run in GitHub Actions (plus `python3 scripts/smoke_test.py`).

## Pull requests

- Describe the problem and the change.
- List affected plugin IDs.
- Include validation result (`python3 scripts/validate_repo.py`).
- For UI/behavior changes in plugins, include a short test note (device/Android version if relevant).
- Do not include unrelated refactors.
