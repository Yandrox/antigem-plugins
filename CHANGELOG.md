# Changelog

All notable changes to this repository/catalog are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This repo uses per-plugin versions in each `manifest.json` (and mirrored in `antigem-plugins.json`); catalog-wide milestones can be tagged as GitHub releases.

## [Unreleased]

### Added
- `long-run-guard`: MCP+skill plugin to mitigate AntiGem ~90s timeout cuts via chunked workflow, checkpoints, heartbeat/resume tools (offline, storage-only).

### Changed
- (Add changes here.)

### Fixed
- (Add fixes here.)

## [2026-12-07] - Catalog maintenance

### Added
- Catalog validation script (`scripts/validate_repo.py`) and GitHub Actions CI workflow.
- `SECURITY.md`, `CONTRIBUTING.md`, issue/PR templates, and release notes template.
- Generated per-plugin `README.md` files and generator script (`scripts/generate_plugin_readmes.py`).
- Unified toolkits for overlapping plugins (image, git, storage, quality, JSON, UI testing, code audit, short-form content, data, file/media, handoff) while preserving existing tool/skill functionality.

### Changed
- Root READMEs (EN/ES) now include categories, type/permission surface, and are kept in sync with `antigem-plugins.json`.
- Catalog/index metadata cleaned (tags/descriptions) so validation passes with 0 warnings.

### Notes
- Plugin count at this milestone: 32 (see `antigem-plugins.json` / badge).
