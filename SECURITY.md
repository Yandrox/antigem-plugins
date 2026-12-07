# Security Policy

## Supported versions

This repository is a community plugin catalog. Security fixes are applied to the latest version of each plugin on the `main` branch. If you use an older copy, update to the latest plugin version from this repo.

## Reporting a vulnerability

Please **do not open a public issue** for a vulnerability or secret leak.

- Preferred: use GitHub's private vulnerability reporting / Security Advisories for this repository (if enabled).
- Otherwise: contact the maintainer privately via GitHub (@Yandrox) with a clear report.

Include: affected plugin ID/version, impact, reproduction steps or proof of concept, and any suggested fix. We will acknowledge and work on a fix as soon as possible.

## Security guidelines for plugins (contributors)

- **No secrets in source or history.** Never commit API keys, tokens, passwords, private keys, or real credentials. Use placeholders and document required env/config names.
- **Least privilege.** Request only the permissions the plugin truly needs. Be explicit when a plugin uses sensitive permissions (`debugger`, `tabs`, `scripting`, broad host/content access, `antigemFiles`, `storage`).
- **No silent destructive actions.** Destructive or remote-transfer operations must be explicit and user-authorized (prefer dry-run/preview defaults). Do not run SSH/rsync/install/delete actions automatically on behalf of the user.
- **Offline-first / no surprise network.** Do not add undeclared network behavior or telemetry. If network is required, document it clearly.
- **No arbitrary code execution.** Do not execute plugin code or untrusted content as part of validation/build steps; treat external data as data, not instructions.
- **Safe file handling.** Validate paths/inputs, avoid path traversal, and preserve originals when transforming files.
- **Bilingual, clear docs.** Document what the plugin does, its permissions, and its limits.

Run `python3 scripts/validate_repo.py` before opening a PR.
