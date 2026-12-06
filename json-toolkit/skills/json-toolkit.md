---
id: json-toolkit
name: JSON Toolkit
description: "ES: Kit offline unificado para JSON en AntiGem. Úsalo para editar JSON local con JSON Pointer (RFC 6901: get/list/test/set/add/remove) con diff y dry_run por defecto, y para inferir/verificar JSON Schema desde muestras. EN: Unified offline JSON toolkit for AntiGem. Use it to edit local JSON via JSON Pointer (RFC 6901: get/list/test/set/add/remove) with diff and dry_run by default, and to infer/verify JSON Schema from samples."
---

# JSON Toolkit / Kit JSON unificado

ES: Este plugin unifica herramientas JSON que antes estaban separadas. Mantiene las mismas tools y flujos.
EN: This plugin unifies JSON tools that used to be separate. It keeps the same tools and workflows.

## Qué incluye / What's included

- **JSON Pointer Editor** (`pointer_get`, `pointer_list`, `pointer_test`, `pointer_edit`) — ver `json-pointer-editor.md`.
- **JSON Schema From Samples** (`schema_infer`, `schema_verify`) — ver `json-schema-from-samples.md`.

## Reglas comunes / Common rules

- Offline/local. No red.
- No usar scripts ad hoc destructivos; preferir tools.
- `pointer_edit` usa `dry_run:true` por defecto y backup antes de escribir.
- Validar resultado (diff, lectura posterior, verificación de schema) antes de dar por terminado.
