---
name: Editor de JSON por puntero / JSON Pointer editor
description: ES: Edita un JSON local con JSON Pointer (RFC 6901): get, list, test, set, add y remove con diff antes de escribir, backup .bak opcional y dry_run por defecto; no usa scripts ad hoc ni red. EN: Edit a local JSON file with JSON Pointer (RFC 6901): get, list, test, set, add and remove with a diff before writing, optional .bak backup and dry_run by default; no ad-hoc scripts or network.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `json-toolkit` (JSON Toolkit). / This skill is now part of the unified `json-toolkit` plugin (JSON Toolkit).

# Editor de JSON por puntero / JSON Pointer editor

## ES

Cambiar un valor anidado en un JSON grande a mano es fácil de romper: se cuentan llaves, se editan comas y se descubre el error al parsear. Esta skill usa **JSON Pointer (RFC 6901)** para direccionar exactamente un valor (`/server/ports/0`, `/features/m~1dark`) y aplicar operaciones pequeñas con vista previa y diff. Todo es local: el worker solo usa `chrome.antigem` para leer y escribir archivos, sin red ni librerías.

**Arquitectura:** el agente elige la operación y el worker hace el trabajo determinista (parseo estricto, resolución del puntero, clonado, comparación profunda, diff de líneas, backup y escritura). Las ediciones usan `dry_run:true` por defecto: primero se revisa `diff` y `after`, y solo se escribe con `dry_run:false`. Nunca se usa `eval`, regex sobre el texto ni reemplazos globales.

### Cuándo usarla

- Cambiar un campo concreto en `manifest.json`, `antigem-plugins.json` o cualquier configuración local grande.
- Añadir un elemento a un array sin reescribir el archivo ni contar índices a ojo.
- Borrar una clave dejando el resto del JSON intacto, con el formato original.
- Verificar un valor antes de editarlo (`test`) para no pisar un cambio reciente.
- Explorar las claves de un objeto con `pointer_list` antes de decidir el puntero.
- Dejar un rastro revisable (diff + backup) en ediciones hechas por agentes.

### Tools

| Tool | Qué hace | Escritura |
| --- | --- | --- |
| `pointer_get` | Devuelve el valor en un puntero, con tipo y vista previa. | No |
| `pointer_list` | Lista claves/índices de un contenedor con su tipo (hasta 50). | No |
| `pointer_test` | Compara en profundidad el valor con `value` y devuelve `match`. | No |
| `pointer_edit` | Aplica `set`, `add`, `remove` o `test` (una o `ops`) y devuelve diff. | Solo con `dry_run:false` |

### Flujo de trabajo

1. **Explora si hace falta.** `pointer_list({path, pointer:'/plugins/0'})` para ver claves e índices reales.
2. **Lee o verifica.** `pointer_get({path, pointer})` para confirmar el valor actual; si debe tener un valor concreto, usa `pointer_test` como guardia.
3. **Previsualiza.** `pointer_edit({path, pointer, op:'set', value:...})` con `dry_run` por defecto. Revisa `operations`, `diff` (con `startLine`, `removed`, `added` y contexto) y `after`.
4. **Decide el destino.** Por defecto se edita el propio `path` en el sitio. Si quieres conservar el original intacto, pasa `output` con otra ruta `.json`.
5. **Escribe solo cuando todo cuadre.** Repite la llamada con `dry_run:false`. El worker crea `<destino>.bak` antes de escribir (salvo `backup:false`) y devuelve `written:true` con la ruta del backup.
6. **Verifica.** Vuelve a `pointer_get` sobre la ruta escrita y comprueba que el diff ya no tiene cambios. Si algo falló, restaura desde el `.bak`.

### Ejemplos

```text
// ver el nombre del primer plugin
pointer_list({path:'~/proyectos/antigem-plugins/antigem-plugins.json', pointer:'/plugins/0'})

// cambiar solo esa versión, sin escribir todavía
pointer_edit({path:'~/proyectos/antigem-plugins/antigem-plugins.json',
  pointer:'/plugins/0/version', op:'set', value:'1.2.0'})

// añadir al final de un array y escribir en otro archivo
pointer_edit({path:'~/config.json', pointer:'/servers/-', op:'add',
  value:{host:'localhost', port:8080}, output:'~/config-editado.json', dry_run:false})

// borrar una clave tras comprobar su valor
pointer_test({path:'~/config.json', pointer:'/debug', value:true})
pointer_edit({path:'~/config.json', pointer:'/debug', op:'remove', dry_run:false})
```

### Reglas

- Los punteros empiezan por `/`; la raíz es `''` o `/`. Las claves con `/` se escriben `~1` y las que tienen `~` se escriben `~0`. Un escape `~` mal formado es error.
- En arrays, el índice debe ser decimal sin ceros a la izquierda; `-` solo es válido con `add` y significa «al final». Un índice fuera de rango no se crea con `set`.
- `set` exige que el destino exista; `add` crea la clave (o reemplaza un objeto) e inserta en arrays. `remove` no puede borrar la raíz. `test` nunca modifica nada y falla en un `ops` si no coincide, abortando el lote.
- `ops` aplica hasta 50 operaciones en orden sobre una copia en memoria: si una falla, **no se escribe nada**. Es útil para `test` + `set` como guardia atómica.
- Se conserva la indentación detectada (2 espacios por defecto o tabuladores) y el salto de línea final del original. El diff se calcula sobre líneas y se limita a 40 por lado; `contentTruncated:true` avisa si la vista previa se cortó.
- Las rutas deben empezar por `~/`, `/sdcard/` o `/data/`, no contener `..` y terminar en `.json`. El archivo de entrada debe existir y ser JSON válido de hasta 4 MiB.
- Nunca pongas secretos en los valores: los respaldos `.bak` quedan en disco con el mismo contenido.
- Todo ocurre en el dispositivo: sin pegar JSON en webs, sin API keys y sin servicios remotos.

Lee `punteros.md` para la sintaxis RFC 6901 completa, tablas de `set`/`add`/`remove`/`test`, mensajes de error y ejemplos de batch atómico.

## EN

Changing one nested value in a large JSON by hand is easy to break: you count braces, edit commas and discover the mistake at parse time. This skill uses **JSON Pointer (RFC 6901)** to address one exact value (`/server/ports/0`, `/features/m~1dark`) and apply small operations with preview and diff. Everything is local: the worker only uses `chrome.antigem` to read and write files, with no network or libraries.

**Architecture:** the agent picks the operation and the worker does the deterministic work (strict parsing, pointer resolution, cloning, deep comparison, line diff, backup and writing). Edits use `dry_run:true` by default: review `diff` and `after` first, and write only with `dry_run:false`. It never uses `eval`, regex over the text or global replacements.

### When to use it

- Change one concrete field in `manifest.json`, `antigem-plugins.json` or another large local config.
- Append an element to an array without rewriting the file or guessing indices.
- Delete a key leaving the rest of the JSON intact, with the original formatting.
- Verify a value before editing it (`test`) so you do not overwrite a recent change.
- Explore an object's keys with `pointer_list` before choosing a pointer.
- Leave a reviewable trail (diff + backup) for edits made by agents.

### Tools

| Tool | What it does | Writes |
| --- | --- | --- |
| `pointer_get` | Returns the value at a pointer, with type and preview. | No |
| `pointer_list` | Lists keys/indices of a container with their types (up to 50). | No |
| `pointer_test` | Deep-compares the value with `value` and returns `match`. | No |
| `pointer_edit` | Applies `set`, `add`, `remove` or `test` (single or `ops`) and returns a diff. | Only with `dry_run:false` |

### Workflow

1. **Explore if needed.** `pointer_list({path, pointer:'/plugins/0'})` to see real keys and indices.
2. **Read or verify.** `pointer_get({path, pointer})` to confirm the current value; use `pointer_test` as a guard when it must equal something specific.
3. **Preview.** `pointer_edit({path, pointer, op:'set', value:...})` with the default `dry_run`. Review `operations`, `diff` (with `startLine`, `removed`, `added` and context) and `after`.
4. **Choose the target.** By default the given `path` is edited in place. To keep the original untouched, pass `output` with another `.json` path.
5. **Write only when everything matches.** Repeat with `dry_run:false`. The worker creates `<target>.bak` before writing (unless `backup:false`) and returns `written:true` with the backup path.
6. **Verify.** Run `pointer_get` again on the written path and confirm the diff no longer shows changes. If something went wrong, restore from the `.bak`.

### Examples

```text
// inspect the first plugin's keys
pointer_list({path:'~/projects/antigem-plugins/antigem-plugins.json', pointer:'/plugins/0'})

// change only that version, without writing yet
pointer_edit({path:'~/projects/antigem-plugins/antigem-plugins.json',
  pointer:'/plugins/0/version', op:'set', value:'1.2.0'})

// append to an array and write to another file
pointer_edit({path:'~/config.json', pointer:'/servers/-', op:'add',
  value:{host:'localhost', port:8080}, output:'~/config-edited.json', dry_run:false})

// delete a key after checking its value
pointer_test({path:'~/config.json', pointer:'/debug', value:true})
pointer_edit({path:'~/config.json', pointer:'/debug', op:'remove', dry_run:false})
```

### Rules

- Pointers start with `/`; the root is `''` or `/`. Keys containing `/` are written `~1` and keys containing `~` are written `~0`. A malformed `~` escape is an error.
- In arrays, the index must be decimal with no leading zeros; `-` is only valid with `add` and means "at the end". An out-of-range index is not created by `set`.
- `set` requires an existing target; `add` creates the key (or replaces an object key) and inserts into arrays. `remove` cannot delete the root. `test` never modifies anything and fails inside an `ops` batch if it does not match, aborting the batch.
- `ops` applies up to 50 operations in order to an in-memory copy: if one fails, **nothing is written**. Useful for `test` + `set` as an atomic guard.
- The detected indentation is preserved (2 spaces by default or tabs), as is the original trailing newline. The diff is line-based and limited to 40 lines per side; `contentTruncated:true` warns when the preview was cut.
- Paths must start with `~/`, `/sdcard/` or `/data/`, contain no `..` and end in `.json`. The input file must exist and be valid JSON up to 4 MiB.
- Never put secrets in values: `.bak` backups keep the same content on disk.
- Everything happens on the device: no pasting JSON into websites, no API keys and no remote services.

Read `punteros.md` for the full RFC 6901 syntax, `set`/`add`/`remove`/`test` tables, error messages and atomic batch examples.
