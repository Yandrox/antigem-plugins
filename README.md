![PLUGINS: 33](./assets/badges/plugins.svg) ![MODE: 100% OFFLINE](./assets/badges/offline.svg) ![PLATFORM: ANTIGEM](./assets/badges/antigem.svg) ![LANG: ES · EN](./assets/badges/lang.svg) ![INSTALL: Yandrox/antigem-plugins](./assets/badges/install.svg)

[Read the README in Spanish](./docs/README.es.md)

# AntiGem community plugins

Public repository with plugins and skills for AntiGem. Everything works offline: JavaScript is bundled in each plugin, with no CDNs or remote services.

## Install

In AntiGem: **Settings → Custom AntiGem Plugins → Repositories** and add `Yandrox/antigem-plugins`.

## Plugins

## How to choose a plugin

- **Need a specific capability?** Search by ID/name in the table, or browse categories below.
- **Skills-only** plugins add guidance/checklists (no MCP tools, no background worker). **MCP** plugins expose tools; check the *Permissions* column before using.
- **Sensitive permissions** (`debugger`, `tabs`, `scripting`, broad host access) mean the plugin can inspect/control pages or apps—use only when needed and review its README/manifest.
- **Unified toolkits** (`*-toolkit`) group related tools to reduce overlap; older standalone IDs may have been merged (see git history).

## Categories

- **Image & design**: [Image Toolkit](./image-toolkit/) (`image-toolkit`), [Theme Audit](./theme-audit/) (`theme-audit`)
- **Code audit & quality**: [API Contract Checker](./api-contract-checker/) (`api-contract-checker`), [Code Audit Toolkit](./code-audit-toolkit/) (`code-audit-toolkit`), [Markdown Link Checker](./markdown-link-checker/) (`markdown-link-checker`), [Quality Toolkit](./quality-toolkit/) (`quality-toolkit`), [Prompt Regression](./prompt-regression/) (`prompt-regression`), [Test Fixture Forge](./test-fixture-forge/) (`test-fixture-forge`)
- **Data & files**: [Data Workbench](./data-workbench/) (`data-workbench`), [File & Media Toolkit](./file-media-toolkit/) (`file-media-toolkit`), [JSON Toolkit](./json-toolkit/) (`json-toolkit`), [Notes Bridge](./notes-bridge/) (`notes-bridge`), [Snippet Forge](./snippet-forge/) (`snippet-forge`), [SQL Sandbox](./sql-sandbox/) (`sql-sandbox`)
- **Testing & automation**: [A11y Audit](./a11y-audit/) (`a11y-audit`), [Bot Forge](./bot-forge/) (`bot-forge`), [UI Test Toolkit](./ui-test-toolkit/) (`ui-test-toolkit`), [CI Bridge](./ci-bridge-mcp/) (`ci-bridge-mcp`), [Task Scheduler Guide](./task-scheduler-guide/) (`task-scheduler-guide`)
- **Handoff & ops**: [Storage Toolkit](./storage-toolkit/) (`storage-toolkit`), [Dependency Resolver](./dependency-resolver-mcp/) (`dependency-resolver-mcp`), [Handoff Toolkit](./handoff-toolkit/) (`handoff-toolkit`), [Long Run Guard](./long-run-guard/) (`long-run-guard`), [Plugin Profiler](./plugin-profiler-mcp/) (`plugin-profiler-mcp`), [Resource Governor](./resource-governor-mcp/) (`resource-governor-mcp`)
- **Git & workflow**: [Git Toolkit](./git-toolkit/) (`git-toolkit`), [Refactor Playbook](./refactor-playbook/) (`refactor-playbook`)
- **Content & docs**: [Shortform Content Toolkit](./shortform-content-toolkit/) (`shortform-content-toolkit`)
- **Android / REA / mini apps / guides**: [Android Access Guide](./android-access-guide/) (`android-access-guide`), [APK Recon](./apk-recon/) (`apk-recon`), [Chrome API Compatibility](./chrome-api-compat/) (`chrome-api-compat`), [MiniApp Preflight](./miniapp-preflight/) (`miniapp-preflight`), [REA Playbook](./rea-playbook/) (`rea-playbook`)

| Plugin | ID | Version | Type | Permissions | Description |
|--------|----|---------|------|-------------|-------------|
| [A11y Audit](./a11y-audit/) | `a11y-audit` | 1.0.2 | MCP (3 tools) | Sensitive: scripting, tabs, activeTab, debugger, <all_urls> | Audit mini apps and WebViews for accessibility: contrast, tap targets, ARIA, alt, focus and names; generate report and fixes. |
| [Android Access Guide](./android-access-guide/) | `android-access-guide` | 1.0.0 | Skills-only | None | Detect shell access mode (ADB, Shizuku, root or none), explains the risk and produces the exact command with activation steps. Skills only, offline. |
| [API Contract Checker](./api-contract-checker/) | `api-contract-checker` | 1.0.0 | MCP (4 tools) | Limited: antigemFiles | Detect drift between local OpenAPI/Swagger/JSON Schema contracts and code: compares versions, extracts routes and fields and produces a Markdown report, without calling the API. Hybrid and offline. |
| [APK Recon](./apk-recon/) | `apk-recon` | 1.0.0 | Skills-only | None | Guided reconnaissance checklist for a local APK using REA: manifest, dangerous permissions, exported components, signature, native ABIs and suspicious strings, with a risk-ranked Markdown report. |
| [Bot Forge](./bot-forge/) | `bot-forge` | 1.0.2 | MCP (4 tools) | Limited: storage, antigemFiles | Offline toolkit to design, generate, audit and document Telegram and Discord bots. It sends no messages and uses no tokens. |
| [UI Test Toolkit](./ui-test-toolkit/) | `ui-test-toolkit` | 1.0.0 | MCP (9 tools) | Sensitive: activeTab, debugger, scripting, tabs, <all_urls> | Unified offline UI testing toolkit: record/replay browser_mcp flows with assertions and reports, and record/run/compare mini app tests with screenshots. |
| [Image Toolkit](./image-toolkit/) | `image-toolkit` | 1.0.0 | MCP (15 tools) | Limited: storage, antigemFiles | Unified offline image & SVG toolkit for AntiGem: inspect/scrub metadata (JPEG/PNG), extract palettes and WCAG contrast, cut sprite sheets, annotate screenshots, generate SVG charts and assets (backgrounds/icons/stickers) with no network. Includes local image-pipeline recipes (ImageMagick/ffmpeg). |
| [Chrome API Compatibility](./chrome-api-compat/) | `chrome-api-compat` | 1.0.0 | Skills-only | None | Bilingual matrix of the chrome.* APIs actually implemented in AntiGem (including stubs and rejections), minimal manifest.json templates and a checklist to replace desktop APIs with native equivalents. Skills only, offline. |
| [CI Bridge](./ci-bridge-mcp/) | `ci-bridge-mcp` | 1.0.0 | MCP (4 tools) | Limited: storage, antigemFiles | Orchestrates CI/CD pipelines (GitHub Actions/GitLab CI) by generating safe commands/API requests, tracking and artifact downloads; without executing or exposing tokens. |
| [Code Audit Toolkit](./code-audit-toolkit/) | `code-audit-toolkit` | 1.0.0 | MCP (2 tools) | Limited: antigemFiles | Unified offline code audit toolkit: secret scanning, license auditing, code-review checklist and stack-trace translation/normalization. |
| [Storage Toolkit](./storage-toolkit/) | `storage-toolkit` | 1.0.0 | MCP (6 tools) | Limited: storage, antigemFiles | Unified offline storage & config toolkit: scan duplicates/leftovers and generate reviewable plans (no deletion), and create config snapshots/diffs/selective restores. |
| [Data Workbench](./data-workbench/) | `data-workbench` | 1.0.0 | MCP (4 tools) | Limited: antigemFiles, storage | Unified offline data/text toolkit: inspect and transform CSV/TSV with declarative rules, and test/explain regex (JS/PCRE) with cases and risks. |
| [Dependency Resolver](./dependency-resolver-mcp/) | `dependency-resolver-mcp` | 1.0.0 | MCP (3 tools) | Limited: storage, antigemFiles | Checks AntiGem plugin/mini-app dependencies (manifest, permissions, binaries, versions, conflicts) and suggests safe installs. |
| [File & Media Toolkit](./file-media-toolkit/) | `file-media-toolkit` | 1.0.0 | MCP (3 tools) | Limited: antigemFiles | Unified offline file/media toolkit: safely inspect/plan/report ZIP/TAR/TAR.GZ and includes local (proot) recipes for PDF, offline OCR and font subsetting. |
| [Git Toolkit](./git-toolkit/) | `git-toolkit` | 1.0.0 | Skills-only | None | Unified offline Git toolkit: Conventional Commits with repo scopes, patch/minor/major decision, merge checklist (tests, version in two places, index updated), CHANGELOG.md generation from git log, and conflict mediation (code/JSON/YAML/Markdown/lockfiles) with steps and verification. Never pushes or decides automatically. Skills only, no network. |
| [Handoff Toolkit](./handoff-toolkit/) | `handoff-toolkit` | 1.0.0 | MCP (5 tools) | Limited: storage, antigemFiles | Unified offline handoff toolkit: generate a portable Markdown block to continue a session in another agent and package/migrate projects between phone and a remote server (VPS) with safe commands (rsync/ssh/tar), manifests and tracking. It does not execute transfers by itself. |
| [Long Run Guard](./long-run-guard/) | `long-run-guard` | 1.0.0 | MCP (7 tools) | Limited: storage | Mitigates AntiGem ~90s timeout cuts with chunked work and checkpoints: saves progress, enables resume, and guides the agent to avoid long silent responses. Offline. |
| [JSON Toolkit](./json-toolkit/) | `json-toolkit` | 1.0.0 | MCP (6 tools) | Limited: antigemFiles | Unified offline JSON toolkit: edit via JSON Pointer (RFC 6901) with diff/backup/dry_run and infer/verify JSON Schema from samples. |
| [Markdown Link Checker](./markdown-link-checker/) | `markdown-link-checker` | 1.0.0 | MCP (3 tools) | Limited: antigemFiles | Scans local Markdown files and reports broken relative links, images and anchors, wrong casing and missing targets, with path and line. Hybrid, offline and no network. |
| [Quality Toolkit](./quality-toolkit/) | `quality-toolkit` | 1.0.0 | MCP (6 tools) | Limited: antigemFiles | Unified offline quality toolkit for AntiGem plugins/MCP: validate/repair repos (manifest/skills/index/README), report overlaps for unification (no merge/delete), diagnose local MCP health and lint skills; includes upgrade and schema-design guides. |
| [MiniApp Preflight](./miniapp-preflight/) | `miniapp-preflight` | 1.0.0 | Skills-only | None | Bilingual preflight checklist before signing or installing mini apps: manifest, permissions, AntiGem.*, bundle, console, screenshot and key; ✅/⚠️/❌ report. Skills only, offline. |
| [Notes Bridge](./notes-bridge/) | `notes-bridge` | 1.0.0 | MCP (5 tools) | Limited: antigemFiles | Export and import notes_mcp notes and to-dos to local Markdown with frontmatter, full-text search and deduplication; prepares a plan to apply with notes_update. Hybrid and offline. |
| [Shortform Content Toolkit](./shortform-content-toolkit/) | `shortform-content-toolkit` | 1.0.0 | MCP (6 tools) | Limited: antigemFiles, storage | Unified offline short-form content toolkit: generate/align/style subtitles (SRT/VTT) and analyze/vary viral scripts with hooks, pacing and CTA. |
| [Plugin Profiler](./plugin-profiler-mcp/) | `plugin-profiler-mcp` | 1.0.0 | MCP (3 tools) | Limited: storage, antigemFiles | Audits AntiGem plugins (permissions, network, sensitive paths, dangerous APIs) and profiles footprint/CPU by sampling; generates a Markdown report. |
| [Prompt Regression](./prompt-regression/) | `prompt-regression` | 1.0.2 | MCP (3 tools) | Limited: storage, antigemFiles | Detect skill drift by storing input→output cases with assertions for format, language, tool choice and length. |
| [REA Playbook](./rea-playbook/) | `rea-playbook` | 1.0.1 | Skills-only | None | Decision tree for using REA well: which tool to pick per artifact, typical arguments and how to read results, summary first and detail afterwards. It does not duplicate REA. |
| [Refactor Playbook](./refactor-playbook/) | `refactor-playbook` | 1.0.0 | Skills-only | None | Playbook for safe atomic refactorings: extract function, rename, inline, simplify conditionals and introduce constants, with steps, risks and verification through tests or search. Skills only, no network. |
| [Resource Governor](./resource-governor-mcp/) | `resource-governor-mcp` | 1.1.0 | MCP (5 tools) | Limited: storage, antigemFiles | Monitor CPU, memory and battery and manage limits/policies for agent-launched processes; samples CPU% by delta and produces safe commands (nice/cpulimit/kill). |
| [Snippet Forge](./snippet-forge/) | `snippet-forge` | 1.0.0 | MCP (6 tools) | Limited: antigemFiles | Offline snippet library with {{name:default}} variables, language tags, search and deterministic rendering; exports to Markdown. Hybrid and offline. |
| [SQL Sandbox](./sql-sandbox/) | `sql-sandbox` | 1.0.0 | Skills-only | None | Local recipe to work with SQLite databases without damaging data: read-only opening, EXPLAIN QUERY PLAN, integrity checks, transactions with rollback and CSV/JSON export, with checks and a backup before writing. Skills only, no network. |
| [Task Scheduler Guide](./task-scheduler-guide/) | `task-scheduler-guide` | 1.0.0 | Skills-only | None | Offline guide to schedule tasks on Android: compares cron in proot, Termux:Tasker, WorkManager and AlarmManager with their limits (Doze, permissions, reboot, battery) and delivers a viable option with activation steps and a test. Skills only, no network. |
| [Test Fixture Forge](./test-fixture-forge/) | `test-fixture-forge` | 1.0.0 | MCP (2 tools) | Limited: antigemFiles | Generate deterministic test data from a seed: JSON, CSV or SQL, with types, ranges, relations and edge cases; stores the seed and fingerprint next to the result so it can be regenerated exactly and verified. Hybrid and offline. |
| [Theme Audit](./theme-audit/) | `theme-audit` | 1.0.0 | MCP (1 tool) | Limited: antigemFiles | Offline WCAG contrast audit for AntiGem themes: computes the ratio of every text/background pair (UI, code, editor and terminal), flags AA/AAA failures and proposes a concrete theme_update for the light and dark themes. Read-only. |

## Maintenance with Quality Toolkit

Use `quality-toolkit` (unified replacement for plugin-doctor / skill-linter / mcp-health-check / mcp-schema-designer / plugin-upgrade-advisor):

- `doctor_validate`: check manifests, skills, index, links and size limits.
- `doctor_fix_index`: rebuild `antigem-plugins.json` from every `manifest.json` (dry-run by default).
- `doctor_generate_readme`: generate the English root README and a Spanish copy in `docs/`, each with a single table and local badges.
- `python3 scripts/generate_plugin_readmes.py`: generate/update per-plugin `README.md` files from `manifest.json` + skills (use `--check` in CI / to verify).
- `doctor_unification_report`: report overlap/unification suggestions (report-only, no merge/delete).
- `lint_skills`: lint skill frontmatter/structure/links.
- `mcp_health`: diagnose local MCP ecosystem health (local files/observations only).

## Security

See [`SECURITY.md`](./SECURITY.md) for vulnerability reporting and plugin security guidelines (no secrets, least privilege, no silent destructive actions).

## Contributing

Contributions are welcome.

1. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`SECURITY.md`](./SECURITY.md).
2. Add or update a plugin folder and its entry in `antigem-plugins.json`.
3. Run `python3 scripts/validate_repo.py
python3 scripts/generate_plugin_readmes.py --check` (must pass).
4. Open a PR with the affected plugin IDs and test notes.

## Repo validation (local / CI)

Run the catalog validator before opening a PR:

```bash
python3 scripts/validate_repo.py
```

It checks `antigem-plugins.json` schema/duplicates, index↔manifest consistency, required files (manifest/icon/declared worker), tool schema basics, JS syntax (`node --check`), per-plugin README freshness, README table/badge sync, and plugin link consistency. GitHub Actions also runs `python3 scripts/smoke_test.py` on pushes/PRs to `main` (`.github/workflows/validate.yml`).

## Versioning

- Plugin versions live in each `manifest.json` (and are mirrored in `antigem-plugins.json`).
- Catalog changes are tracked in [`CHANGELOG.md`](./CHANGELOG.md). Validation/CI must pass before merging.

## Per-plugin limits

- 5000 files maximum.
- 32 MiB per file and 128 MiB per plugin maximum.
- Raise the version in both `manifest.json` and the index when publishing changes.
