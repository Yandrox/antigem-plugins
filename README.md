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
| [Browser Flow Recorder](./browser-flow-recorder/) | `browser-flow-recorder` | 1.0.0 | Turn browser_mcp actions into reproducible flows with assertions, credential redaction, screenshot comparison and a bilingual report. Offline. |
| [Chart Craft](./chart-craft/) | `chart-craft` | 1.0.2 | Generate offline SVG charts for mini apps with axes, accessible tooltips and high-contrast palettes; returns inline SVG and a data URI. |
| [Chrome API Compatibility](./chrome-api-compat/) | `chrome-api-compat` | 1.0.0 | Bilingual matrix of the chrome.* APIs actually implemented in AntiGem (including stubs and rejections), minimal manifest.json templates and a checklist to replace desktop APIs with native equivalents. Skills only, offline. |
| [Code Review Offline](./code-review-offline/) | `code-review-offline` | 1.0.0 | Systematic offline code review before commit: per-language checklists (JS/TS, Kotlin, Python, Dart), mobile anti-patterns and before/after refactors with a severity and file:line report. No network, no login. |
| [Color Palette Extractor](./color-palette-extractor/) | `color-palette-extractor` | 1.0.0 | Extract the dominant palette of a local image (PNG natively; JPEG/WebP when the environment decodes them), cluster colors, assign primary/surface/accent roles, compute WCAG contrast and generate JSON/CSS tokens with preview and backup. Hybrid, offline. |
| [Config Backup & Diff](./config-backup-diff/) | `config-backup-diff` | 1.0.2 | Export and compare local config (skills, MCP, themes and exported notes), show diffs and restore files selectively, offline. |
| [CSV Workbench](./csv-workbench/) | `csv-workbench` | 1.0.0 | Clean and transform local CSV/TSV with declarative rules: normalize headers, deduplicate by key, split/combine columns, filter rows, convert to JSON and show a diff before writing. Hybrid, offline. |
| [Font Subsetter](./font-subsetter/) | `font-subsetter` | 1.0.0 | Offline proot recipes to subset fonts with fontTools: subset by text or by project characters, WOFF2/WOFF/TTF output and missing-glyph verification. Skills only, no network. |
| [Git Conflict Mediator](./git-conflict-mediator/) | `git-conflict-mediator` | 1.0.0 | Merge conflict mediator: classifies conflicts by file type (code, JSON/YAML, Markdown, lockfiles), explains every section and proposes a strategy with steps and verification; never decides automatically or pushes. Skills only, offline. |
| [Git Hygiene](./git-hygiene/) | `git-hygiene` | 1.0.0 | Conventional Commits with repo scopes, patch/minor/major decision, merge checklist (tests, version in two places, index updated) and detection of mixed-responsibility commits, with CHANGELOG.md generation from git log. Skills only, no network. |
| [Image Metadata Scrubber](./image-metadata-scrubber/) | `image-metadata-scrubber` | 1.0.0 | Detect and remove private metadata from local JPEG and PNG files (EXIF, GPS, XMP, IPTC, tEXt, eXIf) with no network. Inspect, back up the original, write a clean image and verify the result. Hybrid and offline. |
| [Image Pipeline](./image-pipeline/) | `image-pipeline` | 1.0.0 | Local proot recipes with ImageMagick and ffmpeg to resize, crop, convert, compress and generate thumbnail/hero/social variants; checks dimensions and size before and after and preserves the original. Skills only, offline. |
| [JSON Pointer Editor](./json-pointer-editor/) | `json-pointer-editor` | 1.0.0 | Edit a local JSON file with JSON Pointer (RFC 6901): get, list, test, set, add and remove with a diff before writing, optional .bak backup and dry_run by default. Hybrid, offline. |
| [JSON Schema From Samples](./json-schema-from-samples/) | `json-schema-from-samples` | 1.0.0 | Infer a Draft 2020-12 JSON Schema from local JSON samples: types, required vs optional fields, enums, formats and type conflicts, with bilingual title/description; samples can be verified against the schema. Hybrid, offline. |
| [License Audit](./license-audit/) | `license-audit` | 1.0.0 | Offline license audit before publishing: scans local folders, reads package.json, LICENSE files and headers, flags copyleft incompatible with MIT, missing licences and unattributed snippets, and generates THIRD_PARTY_NOTICES.md. |
| [Local Assets Lab](./local-assets-lab/) | `local-assets-lab` | 1.1.0 | Generate SVG backgrounds, icons, stickers and palettes offline. |
| [Markdown Link Checker](./markdown-link-checker/) | `markdown-link-checker` | 1.0.0 | Scans local Markdown files and reports broken relative links, images and anchors, wrong casing and missing targets, with path and line. Hybrid, offline and no network. |
| [MCP Health Check](./mcp-health-check/) | `mcp-health-check` | 1.0.0 | Offline health check for the AntiGem MCP ecosystem: inventory of installed plugins and drafts, tool and skill counts, duplicate names, missing workers, version drift, storage size and observations about declined or slow servers. Read-only. |
| [MCP Schema Designer](./mcp-schema-designer/) | `mcp-schema-designer` | 1.0.0 | Skill to design and review MCP tool schemas: consistent names, bilingual descriptions, types and ranges, mutual exclusion, safe defaults, examples and error table. It complements plugin-doctor, which validates the result. |
| [MiniApp Preflight](./miniapp-preflight/) | `miniapp-preflight` | 1.0.0 | Bilingual preflight checklist before signing or installing mini apps: manifest, permissions, AntiGem.*, bundle, console, screenshot and key; ✅/⚠️/❌ report. Skills only, offline. |
| [MiniApp Test Runner](./miniapp-test-runner/) | `miniapp-test-runner` | 1.1.4 | Record, replay, compare and report mini app tests without external services. |
| [Notes Bridge](./notes-bridge/) | `notes-bridge` | 1.0.0 | Export and import notes_mcp notes and to-dos to local Markdown with frontmatter, full-text search and deduplication; prepares a plan to apply with notes_update. Hybrid and offline. |
| [OCR Offline Recipe](./ocr-offline-recipe/) | `ocr-offline-recipe` | 1.0.0 | Local proot recipe to extract text from images and scanned PDFs with Tesseract: languages, ImageMagick/ffmpeg preprocessing, TXT/TSV/JSON output with coordinates and verification. Warns when a language is missing. Skills only, no network. |
| [Offline Subs](./offline-subs/) | `offline-subs` | 1.0.1 | Generate SRT/VTT from scripts, align subtitles to real video duration and create ready styles for Shorts, Reels and YouTube, offline. |
| [PDF Toolkit](./pdf-toolkit/) | `pdf-toolkit` | 1.0.0 | Offline proot recipes to split, merge, compress, rotate and extract text or images from PDFs with qpdf, poppler and ghostscript, checking the page count before and after. Skills only, no network. |
| [Plugin Doctor](./plugin-doctor/) | `plugin-doctor` | 1.3.0 | Validate and repair AntiGem plugin repositories; generates an English root README plus a Spanish copy in docs/, each with a single table and local SVG badges. |
| [Plugin Upgrade Advisor](./plugin-upgrade-advisor/) | `plugin-upgrade-advisor` | 1.0.0 | Compare the local inventory with the repo index, read changelogs from git log, classifies version-bump risk and proposes a safe upgrade order. Skills only, offline. |
| [Prompt Regression](./prompt-regression/) | `prompt-regression` | 1.0.2 | Detect skill drift by storing input→output cases with assertions for format, language, tool choice and length. |
| [REA Playbook](./rea-playbook/) | `rea-playbook` | 1.0.1 | Decision tree for using REA well: which tool to pick per artifact, typical arguments and how to read results, summary first and detail afterwards. It does not duplicate REA. |
| [Refactor Playbook](./refactor-playbook/) | `refactor-playbook` | 1.0.0 | Playbook for safe atomic refactorings: extract function, rename, inline, simplify conditionals and introduce constants, with steps, risks and verification through tests or local search. Skills only, offline. |
| [Regex Workbench](./regex-workbench/) | `regex-workbench` | 1.0.0 | Test and explain regular expressions with Spanish and Unicode offline: tokens, test cases, false positives, backtracking risk and JS/PCRE/POSIX conversions. |
| [Screenshot Annotator](./screenshot-annotator/) | `screenshot-annotator` | 1.0.0 | Annotate screenshots without modifying them: generate an SVG overlay with arrows, rectangles, numbers and text, a dependency-free HTML viewer showing original and overlay, and a bilingual Markdown bug report. Hybrid and offline. |
| [Secret Scanner](./secret-scanner/) | `secret-scanner` | 1.0.0 | Offline secret scanner before publishing: detects OpenAI, Google, GitHub, AWS keys, JWTs, tokens and plaintext passwords, skips lockfiles and examples, and reports file:line, confidence, .gitignore entries and rotation steps. Never modifies files. |
| [Session Handoff](./session-handoff/) | `session-handoff` | 1.0.0 | Generates a compact, portable Markdown block to continue a session in another agent (OpenCode, Jarvis, Claude Code, Codex): objective, decisions, completed work, blockers, repo state, relevant paths, open items and next step. Offline, no actions, no secrets. |
| [Skill Linter](./skill-linter/) | `skill-linter` | 1.0.0 | Offline content linter for AntiGem skills: validates frontmatter, requires ES/EN sections, checks detail-file references and links, measures length and flags possible injected instructions. Complements plugin-doctor, which checks structure. Read-only. |
| [Snippet Forge](./snippet-forge/) | `snippet-forge` | 1.0.0 | Offline snippet library with {{name:default}} variables, language tags, search and deterministic rendering; exports to Markdown. Hybrid and offline. |
| [Sprite Sheet Cutter](./sprite-sheet-cutter/) | `sprite-sheet-cutter` | 1.0.0 | Cut a local PNG/JPEG/WebP sprite sheet with a grid or cell map: validates dimensions and bounds, generates JSON with name, rect and duration, and provides ffmpeg recipes to extract each frame. Hybrid, offline. |
| [SQL Sandbox](./sql-sandbox/) | `sql-sandbox` | 1.0.0 | Local recipe for SQLite databases: read-only opening, `EXPLAIN QUERY PLAN`, integrity checks, transactions with rollback and CSV/JSON export, with a backup and checks before writing. Skills only, offline. |
| [Storage Cleaner](./storage-cleaner/) | `storage-cleaner` | 1.1.1 | Scan duplicates, large files and project leftovers; generate a plan and report without deleting anything. |
| [Task Scheduler Guide](./task-scheduler-guide/) | `task-scheduler-guide` | 1.0.0 | Offline guide to schedule tasks on Android: compares cron in proot, Termux:Tasker, WorkManager and AlarmManager with Doze/battery/reboot limits, activation steps and a real test. Skills only, no network. |
| [Test Fixture Forge](./test-fixture-forge/) | `test-fixture-forge` | 1.0.0 | Deterministic test data from a seed: JSON, CSV or SQL with types, ranges, relations and edge cases; stores the seed and SHA-256 fingerprint in a recipe to regenerate and verify the exact fixture. Hybrid, offline. |
| [Theme Audit](./theme-audit/) | `theme-audit` | 1.0.0 | Offline WCAG contrast audit for AntiGem themes: computes the ratio of every text/background pair (UI, code, editor and terminal), flags AA/AAA failures and proposes a concrete theme_update for the light and dark themes. Read-only. |
| [Trace Translator](./trace-translator/) | `trace-translator` | 1.0.0 | Normalise Java, Kotlin, Dart and JS stack traces: group repeated frames, flag project frames, separate root cause from symptom, translate common messages and suggest next steps. Offline, no external services. |
| [Viral Script Lab](./viral-script-lab/) | `viral-script-lab` | 1.0.2 | Analyse short-form scripts (hook, cuts, pace, 3 acts and CTA) and generate titles and hashtags offline. |
| [ZIP Archive Explorer](./zip-archive-explorer/) | `zip-archive-explorer` | 1.0.0 | Inspect local ZIP, TAR and TAR.GZ archives without extracting: list paths, sizes and dates, detect traversal, absolute paths, symlinks and encryption, and propose safe extraction commands with overwrite control. Hybrid and offline. |
| [CI Bridge](./ci-bridge-mcp/) | `ci-bridge-mcp` | 1.0.0 | Orchestrates CI/CD pipelines (GitHub Actions/GitLab CI) by generating safe commands/API requests, tracking and artifact downloads; without executing or exposing tokens. |
| [Dependency Resolver](./dependency-resolver-mcp/) | `dependency-resolver-mcp` | 1.0.0 | Checks AntiGem plugin/mini-app dependencies (manifest, permissions, binaries, versions, conflicts) and suggests safe installs. |
| [Handoff MCP](./handoff-mcp/) | `handoff-mcp` | 1.0.0 | Package and migrate sessions/projects between phone and a remote server (VPS) with safe rsync/ssh commands, manifests and tracking. |
| [Plugin Profiler](./plugin-profiler-mcp/) | `plugin-profiler-mcp` | 1.0.0 | Audits AntiGem plugins (permissions, network, sensitive paths, dangerous APIs) and profiles footprint/CPU by sampling; generates a Markdown report. |
| [Resource Governor](./resource-governor-mcp/) | `resource-governor-mcp` | 1.1.0 | Monitor CPU, memory and battery and manage limits/policies for agent-launched processes; samples CPU% by delta and produces safe commands (nice/cpulimit/kill). |

## Maintenance with Plugin Doctor

- `doctor_validate`: check manifests, skills, index, links and size limits.
- `doctor_fix_index`: rebuild `antigem-plugins.json` from every `manifest.json`.
- `doctor_generate_readme`: generate the English root README and a Spanish copy in `docs/`, each with a single table and local badges.

## Per-plugin limits

- 5000 files maximum.
- 32 MiB per file and 128 MiB per plugin maximum.
- Raise the version in both `manifest.json` and the index when publishing changes.
