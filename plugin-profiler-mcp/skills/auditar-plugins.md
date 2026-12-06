---
name: Auditar plugins / Plugin profiling
description: ES: Audita plugins de AntiGem (permisos, red, rutas sensibles, APIs peligrosas) y perfila su huella/CPU por muestreo; genera informe Markdown. EN: Audits AntiGem plugins (permissions, network, sensitive paths, dangerous APIs) and profiles footprint/CPU by sampling; generates a Markdown report.
---

# Auditar plugins / Plugin profiling

## ES

Análisis **offline y estático** (heurístico): no ejecuta el plugin ni usa sandbox Node/AST. Sirve para revisión rápida antes de instalar/publicar.

1. `pp_audit`: indica `extension_id` (lee `~/extensions/<id>`) o `path`. Revisa `manifest.json`, permisos declarados vs uso detectado, `fetch/XHR/WebSocket`, `eval/new Function`, acceso a cookies/debugger/downloads, rutas sensibles y señales de ofuscación. Devuelve hallazgos con severidad.
2. `pp_profile`: mide huella en disco (archivos/bytes/extensiones). Si pasas `pids` (y opcional `pattern`), muestrea RSS y CPU% por delta desde `/proc` (`sample_ms`).
3. `pp_report`: genera Markdown con la última auditoría/perfil; usa `output` + `dry_run:false` para guardarlo.

Limitaciones: heurístico (falsos positivos/negativos), no enumera todos los procesos por seguridad (pasa PIDs explícitos), y en algunos dispositivos `/proc/stat` no es legible (CPU delta puede quedar en null).

## EN

**Offline static** (heuristic) analysis: it does not execute the plugin and does not use a Node/AST sandbox. Useful for quick review before installing/publishing.

1. `pp_audit`: pass `extension_id` (reads `~/extensions/<id>`) or `path`. Checks `manifest.json`, declared vs detected permissions, `fetch/XHR/WebSocket`, `eval/new Function`, cookie/debugger/downloads access, sensitive paths and obfuscation signals. Returns severity-ranked findings.
2. `pp_profile`: measures disk footprint (files/bytes/extensions). If you pass `pids` (and optional `pattern`), it samples RSS and CPU% delta from `/proc` (`sample_ms`).
3. `pp_report`: generates Markdown from the latest audit/profile; use `output` + `dry_run:false` to save it.

Limitations: heuristic (false positives/negatives), does not enumerate all processes for safety (pass explicit PIDs), and on some devices `/proc/stat` is unreadable (CPU delta may be null).
