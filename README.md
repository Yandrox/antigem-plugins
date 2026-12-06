![PLUGINS: 55](./assets/badges/plugins.svg) ![MODE: 100% OFFLINE](./assets/badges/offline.svg) ![PLATFORM: ANTIGEM](./assets/badges/antigem.svg) ![LANG: ES · EN](./assets/badges/lang.svg) ![INSTALL: Yandrox/antigem-plugins](./assets/badges/install.svg)

[Read the README in Spanish](./docs/README.es.md)

# AntiGem community plugins

Public repository with plugins and skills for AntiGem. Everything works offline: JavaScript is bundled in each plugin, with no CDNs or remote services.

## Install

In AntiGem: **Settings → Custom AntiGem Plugins → Repositories** and add `Yandrox/antigem-plugins`.

## Plugins

| Plugin | ID | Version | Description |
| --- | --- | --- | --- |
| [A11y Audit](./a11y-audit/) | `a11y-audit` | 1.0.2 | Audit mini apps and WebViews for accessibility: contrast, tap targets, ARIA, alt, focus and names; generate report and fixes. |
| [Android Access Guide](./android-access-guide/) | `android-access-guide` | 1.0.0 | Detect shell access mode (ADB, Shizuku, root or none), explains the risk and produces the exact command with activation steps. Skills only, offline. |
| [API Contract Checker](./api-contract-checker/) | `api-contract-checker` | 1.0.0 | Detect drift between local OpenAPI/Swagger/JSON Schema contracts and code: compares versions, extracts routes and fields and produces a Markdown report, without calling the API. Hybrid and offline. |
| [APK Recon](./apk-recon/) | `apk-recon` | 1.0.0 | Guided reconnaissance checklist for a local APK using REA: manifest, dangerous permissions, exported components, signature, native ABIs and suspicious strings, with a risk-ranked Markdown report. |
| [Bot Forge](./bot-forge/) | `bot-forge` | 1.0.2 | Offline toolkit to design, generate, audit and document Telegram and Discord bots. It sends no messages and uses no tokens. |
| [Chrome API Compatibility](./chrome-api-compat/) | `chrome-api-compat` | 1.0.0 | Bilingual matrix of the chrome.* APIs actually implemented in AntiGem (including stubs and rejections), minimal manifest.json templates and a checklist to replace desktop APIs with native equivalents. Skills only, offline. |
| [Code Review Offline](./code-review-offline/) | `code-review-offline` | 1.0.0 | Systematic offline code review before commit: per-language checklists (JS/TS, Kotlin, Python, Dart), mobile anti-patterns and before/after refactors with a severity and file:line report. No network, no login. |
| [Config Backup & Diff](./config-backup-diff/) | `config-backup-diff` | 1.0.2 | Export and compare local config (skills, MCP, themes and exported notes), show diffs and restore files selectively, offline. |
| [CSV Workbench](./csv-workbench/) | `csv-workbench` | 1.0.0 | Clean and transform local CSV/TSV with declarative rules: normalize headers, deduplicate by key, split/combine columns, filter rows, convert to JSON and show a diff before writing. Hybrid, offline. |
| [Font Subsetter](./font-subsetter/) | `font-subsetter` | 1.0.0 | Offline proot recipes to subset fonts with fontTools: subset by text or by project characters, WOFF2/WOFF/TTF output and missing-glyph verification. Skills only, no network. |
| [Git Conflict Mediator](./git-conflict-mediator/) | `git-conflict-mediator` | 1.0.0 | Merge conflict mediator: classifies conflicts by file type (code, JSON/YAML, Markdown, lockfiles), explains every section and proposes a strategy with steps and verification; never decides automatically or pushes. Skills only, offline. |
| [Git Hygiene](./git-hygiene/) | `git-hygiene` | 1.0.0 | Conventional Commits with repo scopes, patch/minor/major decision, merge checklist (tests, version in two places, index updated) and detection of mixed-responsibility commits, with CHANGELOG.md generation from git log. Skills only, no network. |
| [JSON Pointer Editor](./json-pointer-editor/) | `json-pointer-editor` | 1.0.0 | Edit a local JSON file with JSON Pointer (RFC 6901): get, list, test, set, add and remove with a diff before writing, optional .bak backup and dry_run by default. Hybrid, offline. |
| [JSON Schema From Samples](./json-schema-from-samples/) | `json-schema-from-samples` | 1.0.0 | Infer a Draft 2020-12 JSON Schema from local JSON samples: types, required vs optional fields, enums, formats and type conflicts, with bilingual title/description; samples can be verified against the schema. Hybrid, offline. |
| [JSON Toolkit](./json-toolkit/) | `json-toolkit` | 1.0.0 | Unified offline JSON toolkit: edit local JSON via JSON Pointer (RFC 6901) with diff/backup/dry_run and infer/verify JSON Schema from samples. Merges json-pointer-editor and json-schema-from-samples. |
| [License Audit](./license-audit/) | `license-audit` | 1.0.0 | Offline license audit before publishing: scans local folders, reads package.json, LICENSE files and headers, flags copyleft incompatible with MIT, missing licences and unattributed snippets, and generates THIRD_PARTY_NOTICES.md. |
| [Markdown Link Checker](./markdown-link-checker/) | `markdown-link-checker` | 1.0.0 | Scans local Markdown files and reports broken relative links, images and anchors, wrong casing and missing targets, with path and line. Hybrid, offline and no network. |
| [MiniApp Preflight](./miniapp-preflight/) | `miniapp-preflight` | 1.0.0 | Bilingual preflight checklist before signing or installing mini apps: manifest, permissions, AntiGem.*, bundle, console, screenshot and key; ✅/⚠️/❌ report. Skills only, offline. |
| [MiniApp Test Runner](./miniapp-test-runner/) | `miniapp-test-runner` | 1.1.4 | Record, replay, compare and report mini app tests without external services. |
| [UI Test Toolkit](./ui-test-toolkit/) | `ui-test-toolkit` | 1.0.0 | Unified offline UI testing toolkit: record/replay browser_mcp flows with assertions, redaction and reports, plus record/run/compare mini app tests with screenshots and DOM assertions. Merges browser-flow-recorder and miniapp-test-runner. |
| [Notes Bridge](./notes-bridge/) | `notes-bridge` | 1.0.0 | Export and import notes_mcp notes and to-dos to local Markdown with frontmatter, full-text search and deduplication; prepares a plan to apply with notes_update. Hybrid and offline. |
| [OCR Offline Recipe](./ocr-offline-recipe/) | `ocr-offline-recipe` | 1.0.0 | Local proot recipe to extract text from images and scanned PDFs with Tesseract: languages, ImageMagick/ffmpeg preprocessing, TXT/TSV/JSON output with coordinates and verification. Warns when a language is missing. Skills only, no network. |
| [Offline Subs](./offline-subs/) | `offline-subs` | 1.0.1 | Generate SRT/VTT from scripts, align subtitles to real video duration and create ready styles for Shorts, Reels and YouTube, offline. |
| [PDF Toolkit](./pdf-toolkit/) | `pdf-toolkit` | 1.0.0 | Offline proot recipes to split, merge, compress, rotate and extract text or images from PDFs with qpdf, poppler and ghostscript, checking the page count before and after. Skills only, no network. |
| [Prompt Regression](./prompt-regression/) | `prompt-regression` | 1.0.2 | Detect skill drift by storing input→output cases with assertions for format, language, tool choice and length. |
| [REA Playbook](./rea-playbook/) | `rea-playbook` | 1.0.1 | Decision tree for using REA well: which tool to pick per artifact, typical arguments and how to read results, summary first and detail afterwards. It does not duplicate REA. |
| [Data Workbench](./data-workbench/) | `data-workbench` | 1.0.0 | Unified offline data/text toolkit: inspect/transform CSV/TSV with declarative rules and explain/test regex (JS/PCRE) with cases and risks. Merges csv-workbench and regex-workbench. |
| [Refactor Playbook](./refactor-playbook/) | `refactor-playbook` | 1.0.0 | Playbook for safe atomic refactorings: extract function, rename, inline, simplify conditionals and introduce constants, with steps, risks and verification through tests or local search. Skills only, offline. |
| [Quality Toolkit](./quality-toolkit/) | `quality-toolkit` | 1.0.0 | Unified offline quality toolkit: validate/repair plugin repos (manifest/skills/index/READMEs/badges), report overlap/unification suggestions (report-only), lint skills, diagnose local MCP health, and includes plugin-upgrade/mcp-schema design guides. Merges plugin-doctor, plugin-upgrade-advisor, mcp-health-check, skill-linter, mcp-schema-designer. |
| [Regex Workbench](./regex-workbench/) | `regex-workbench` | 1.0.0 | Test and explain regular expressions with Spanish and Unicode offline: tokens, test cases, false positives, backtracking risk and JS/PCRE/POSIX conversions. |
| [Secret Scanner](./secret-scanner/) | `secret-scanner` | 1.0.0 | Offline secret scanner before publishing: detects OpenAI, Google, GitHub, AWS keys, JWTs, tokens and plaintext passwords, skips lockfiles and examples, and reports file:line, confidence, .gitignore entries and rotation steps. Never modifies files. |
| [Session Handoff](./session-handoff/) | `session-handoff` | 1.0.0 | Generates a compact, portable Markdown block to continue a session in another agent (OpenCode, Jarvis, Claude Code, Codex): objective, decisions, completed work, blockers, repo state, relevant paths, open items and next step. Offline, no actions, no secrets. |
| [Snippet Forge](./snippet-forge/) | `snippet-forge` | 1.0.0 | Offline snippet library with {{name:default}} variables, language tags, search and deterministic rendering; exports to Markdown. Hybrid and offline. |
| [SQL Sandbox](./sql-sandbox/) | `sql-sandbox` | 1.0.0 | Local recipe for SQLite databases: read-only opening, `EXPLAIN QUERY PLAN`, integrity checks, transactions with rollback and CSV/JSON export, with a backup and checks before writing. Skills only, offline. |
| [Task Scheduler Guide](./task-scheduler-guide/) | `task-scheduler-guide` | 1.0.0 | Offline guide to schedule tasks on Android: compares cron in proot, Termux:Tasker, WorkManager and AlarmManager with Doze/battery/reboot limits, activation steps and a real test. Skills only, no network. |
| [Test Fixture Forge](./test-fixture-forge/) | `test-fixture-forge` | 1.0.0 | Deterministic test data from a seed: JSON, CSV or SQL with types, ranges, relations and edge cases; stores the seed and SHA-256 fingerprint in a recipe to regenerate and verify the exact fixture. Hybrid, offline. |
| [Theme Audit](./theme-audit/) | `theme-audit` | 1.0.0 | Offline WCAG contrast audit for AntiGem themes: computes the ratio of every text/background pair (UI, code, editor and terminal), flags AA/AAA failures and proposes a concrete theme_update for the light and dark themes. Read-only. |
| [Shortform Content Toolkit](./shortform-content-toolkit/) | `shortform-content-toolkit` | 1.0.0 | Unified offline short-form content toolkit: generate/align/style subtitles (SRT/VTT) and analyze/vary viral scripts with hooks, pacing and CTA. Merges offline-subs and viral-script-lab. |
| [CI Bridge](./ci-bridge-mcp/) | `ci-bridge-mcp` | 1.0.0 | Orchestrates CI/CD pipelines (GitHub Actions/GitLab CI) by generating safe commands/API requests, tracking and artifact downloads; without executing or exposing tokens. |
| [Code Audit Toolkit](./code-audit-toolkit/) | `code-audit-toolkit` | 1.0.0 | Unified offline code audit toolkit: secret scanning, license auditing, code-review checklists and stack-trace translation/normalization. Merges secret-scanner, license-audit, code-review-offline, trace-translator. |
| [Dependency Resolver](./dependency-resolver-mcp/) | `dependency-resolver-mcp` | 1.0.0 | Checks AntiGem plugin/mini-app dependencies (manifest, permissions, binaries, versions, conflicts) and suggests safe installs. |
| [File & Media Toolkit](./file-media-toolkit/) | `file-media-toolkit` | 1.0.0 | Unified offline file/media toolkit: safely inspect/plan/report ZIP/TAR/TAR.GZ archives and includes local proot recipes for PDF, offline OCR and font subsetting. Merges zip-archive-explorer, pdf-toolkit, ocr-offline-recipe, font-subsetter. |
| [Handoff MCP](./handoff-mcp/) | `handoff-mcp` | 1.0.0 | Package and migrate sessions/projects between phone and a remote server (VPS) with safe rsync/ssh commands, manifests and tracking. |
| [Plugin Profiler](./plugin-profiler-mcp/) | `plugin-profiler-mcp` | 1.0.0 | Audits AntiGem plugins (permissions, network, sensitive paths, dangerous APIs) and profiles footprint/CPU by sampling; generates a Markdown report. |
| [Resource Governor](./resource-governor-mcp/) | `resource-governor-mcp` | 1.1.0 | Monitor CPU, memory and battery and manage limits/policies for agent-launched processes; samples CPU% by delta and produces safe commands (nice/cpulimit/kill). |

## Maintenance with Quality Toolkit

Use `quality-toolkit` (unified replacement for plugin-doctor / skill-linter / mcp-health-check / mcp-schema-designer / plugin-upgrade-advisor):

- `doctor_validate`: check manifests, skills, index, links and size limits.
- `doctor_fix_index`: rebuild `antigem-plugins.json` from every `manifest.json` (dry-run by default).
- `doctor_generate_readme`: generate the English root README and a Spanish copy in `docs/`, each with a single table and local badges.
- `doctor_unification_report`: report overlap/unification suggestions (report-only, no merge/delete).
- `lint_skills`: lint skill frontmatter/structure/links.
- `mcp_health`: diagnose local MCP ecosystem health (local files/observations only).

## Per-plugin limits

- 5000 files maximum.
- 32 MiB per file and 128 MiB per plugin maximum.
- Raise the version in both `manifest.json` and the index when publishing changes.
