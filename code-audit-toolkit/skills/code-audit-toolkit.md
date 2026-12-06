---
id: code-audit-toolkit
name: Code Audit Toolkit
description: "ES: Kit offline unificado de auditoría de código. Úsalo para escanear secretos antes de publicar, auditar licencias, hacer code review sistemático (JS/TS/Kotlin/Python/Dart) y traducir/normalizar stack traces. EN: Unified offline code audit toolkit. Use it to scan secrets before publishing, audit licenses, do systematic code review (JS/TS/Kotlin/Python/Dart), and translate/normalize stack traces."
---

# Code Audit Toolkit / Kit de auditoría de código

ES: Unifica auditorías de código/seguridad que antes estaban separadas. Mantiene tools y skills.
EN: Unifies code/security audits that used to be separate. Keeps tools and skills.

## Qué incluye / What's included
- **Secret Scanner** (`secrets_scan`) — ver `secretos.md`.
- **License Audit** (`license_scan`) — ver `licencias.md`.
- **Code Review Offline** (skill/checklists) — ver `code-review.md`.
- **Trace Translator** (skill) — ver `stack-traces.md`.

## Reglas comunes / Common rules
- Offline/local. No red.
- No exponer secretos en reportes; enmascarar/redactar.
- Hallazgos con severidad y archivo/línea cuando aplique.
- No modificar código automáticamente salvo pedido explícito; preferir informe + fix sugerido.
