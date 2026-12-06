# Punteros y operaciones / Pointers and operations

## ES

JSON Pointer (RFC 6901) es una cadena que direcciona un valor dentro de un documento JSON. No es una ruta de archivo ni una expresión regular: es una secuencia de tokens separados por `/`.

### Sintaxis

| Puntero | Significado |
| --- | --- |
| `""` o `/` | Documento raíz. |
| `/name` | Clave `name` del objeto raíz. |
| `/server/ports/0` | Primer elemento de `server.ports`. |
| `/a~1b` | Clave `a/b` (el carácter `/` se escapa como `~1`). |
| `/m~0n` | Clave `m~n` (el carácter `~` se escapa como `~0`). |
| `/a~01b` | Clave `a~1b` (primero `~0`, luego el `1` literal). |
| `/servers/-` | Posición de inserción al final de un array, **solo** con `add`. |

Reglas de escape: `~1` → `/` y `~0` → `~`, **en ese orden**. Cualquier otro `~` (por ejemplo `~2` o un `~` suelto) es un error. Los índices de array no admiten ceros a la izquierda (`01` es inválido).

Documento de ejemplo para las secciones siguientes:

```json
{
  "name": "demo",
  "server": {"host": "localhost", "ports": [8080, 8081]},
  "features": {"a/b": true, "debug": false},
  "tags": ["local"]
}
```

### Operaciones de `pointer_edit`

| `op` | Puntero existente | Puntero ausente | Efecto principal |
| --- | --- | --- | --- |
| `set` | Reemplaza el valor. | Error: usa `add`. | Cambio estricto, sin crear claves. |
| `add` | En objeto, reemplaza la clave; en array, inserta antes del índice. | Crea la clave o inserta en el array. | Creación/inserción. |
| `remove` | Borra la clave o el elemento (el array se reindexa). | Error. | Borrado. Raíz prohibida. |
| `test` | Compara en profundidad con `value`. | `match:false` (o error dentro de `ops`). | Solo lectura; guardia. |

**Deep equal:** para objetos compara claves y valores sin importar el orden; para arrays respeta orden y longitud; para `null`, booleanos, números y strings compara por valor. `1` y `"1"` no son iguales.

Ejemplos sobre el documento anterior:

```text
pointer_get({path:'~/demo.json', pointer:'/server/ports/1'})            → 8081
pointer_get({path:'~/demo.json', pointer:'/features/a~1b'})            → true
pointer_list({path:'~/demo.json', pointer:'/server'})                  → host, ports
pointer_test({path:'~/demo.json', pointer:'/server/host', value:'localhost'}) → match:true
pointer_edit({path:'~/demo.json', pointer:'/server/ports/0', op:'set', value:9090})
pointer_edit({path:'~/demo.json', pointer:'/tags/-', op:'add', value:'offline'})
pointer_edit({path:'~/demo.json', pointer:'/features/debug', op:'remove'})
```

Resultado esperado tras las tres ediciones (con `dry_run:false`):

```json
{
  "name": "demo",
  "server": {"host": "localhost", "ports": [9090, 8081]},
  "features": {"a/b": true},
  "tags": ["local", "offline"]
}
```

### Lote atómico con `ops`

`ops` aplica varias operaciones en orden sobre una copia en memoria. Si una falla, el worker devuelve error y **no escribe nada**, aunque las operaciones anteriores hubieran tenido éxito.

```text
pointer_edit({
  path: '~/demo.json',
  ops: [
    {op:'test', pointer:'/name', value:'demo'},
    {op:'set', pointer:'/name', value:'produccion'},
    {op:'add', pointer:'/features/newFlag', value:false}
  ],
  dry_run: true
})
```

Con `dry_run:true` verás `operations` con las tres acciones y un `diff` con el bloque de líneas cambiadas. Cambia a `dry_run:false` para escribir; el backup `.bak` se crea justo antes de la escritura.

### Diff y salida

El worker devuelve:

```text
operations: [{op, pointer, changed}, ...]
diff: {changed, startLine, removedCount, addedCount, removed, added, truncated, contextBefore, contextAfter}
before / after: texto completo (recortado a 64 KiB con contentTruncated:true)
valueAtPointer: valor final del puntero cuando solo hubo una operación
written: true solo con dry_run:false y diff.changed
backup: ruta .bak creada, o null
target: ruta escrita (path o output)
```

El diff compara **líneas**: calcula el prefijo y sufijo comunes y muestra el bloque cambiado con hasta 3 líneas de contexto. Es un resumen legible, no un parche aplicable; para aplicar cambios usa siempre las tools.

### Errores frecuentes

| Mensaje (ES / EN) | Causa | Solución |
| --- | --- | --- |
| `El puntero debe empezar por /...` | Falta la `/` inicial. | Usa `/a/b` o `''` para la raíz. |
| `Escape ~ inválido...` | Hay `~2` o un `~` sin `0`/`1`. | Escapa `~` como `~0` y `/` como `~1`. |
| `No existe la clave intermedia...` | Un token del camino no existe. | Usa `pointer_list` para ver las claves reales. |
| `set requiere un destino existente...` | `set` sobre clave ausente. | Usa `op:'add'`. |
| `Token de array inválido...` | Índice con ceros a la izquierda o no numérico. | Usa `0`, `1`, … o `-` con `add`. |
| `JSON no válido en...` | El archivo de entrada no parsea. | Corrígelo antes de editar; la skill no repara sintaxis. |
| `test falló en...` | El guardia no coincide. | Comprueba el valor con `pointer_get`. |
| `No se puede eliminar el documento raíz` | `remove` con puntero raíz. | Elimina una clave concreta o usa `output`. |

### Límites y seguridad

- Archivo de entrada: máximo 4 MiB; vista previa devuelta: 64 KiB; diff: 40 líneas por lado; `ops`: 50 operaciones.
- Solo rutas `~/`, `/sdcard/` o `/data/`, sin `..`, con extensión `.json`.
- `dry_run` es `true` por defecto: una llamada sin ese campo **nunca escribe**.
- `output` permite escribir en otro archivo: el original queda intacto y el backup se crea sobre el destino.
- No se ejecuta código del JSON ni se hacen reemplazos de texto: las operaciones trabajan sobre el árbol parseado y se vuelve a serializar con la indentación detectada.

## EN

JSON Pointer (RFC 6901) is a string that addresses a value inside a JSON document. It is neither a file path nor a regular expression: it is a sequence of tokens separated by `/`.

### Syntax

| Pointer | Meaning |
| --- | --- |
| `""` or `/` | Root document. |
| `/name` | Key `name` of the root object. |
| `/server/ports/0` | First element of `server.ports`. |
| `/a~1b` | Key `a/b` (`/` is escaped as `~1`). |
| `/m~0n` | Key `m~n` (`~` is escaped as `~0`). |
| `/a~01b` | Key `a~1b` (first `~0`, then literal `1`). |
| `/servers/-` | Insertion position at the end of an array, **only** with `add`. |

Escape rules: `~1` → `/` and `~0` → `~`, **in that order**. Any other `~` (for example `~2` or a bare `~`) is an error. Array indices do not allow leading zeros (`01` is invalid).

Sample document for the next sections:

```json
{
  "name": "demo",
  "server": {"host": "localhost", "ports": [8080, 8081]},
  "features": {"a/b": true, "debug": false},
  "tags": ["local"]
}
```

### `pointer_edit` operations

| `op` | Existing pointer | Missing pointer | Main effect |
| --- | --- | --- | --- |
| `set` | Replaces the value. | Error: use `add`. | Strict change, no key creation. |
| `add` | In an object, replaces the key; in an array, inserts before the index. | Creates the key or inserts into the array. | Creation/insertion. |
| `remove` | Deletes the key or element (array is reindexed). | Error. | Deletion. Root forbidden. |
| `test` | Deep-compares with `value`. | `match:false` (or error inside `ops`). | Read-only guard. |

**Deep equal:** objects compare keys and values regardless of order; arrays respect order and length; `null`, booleans, numbers and strings compare by value. `1` and `"1"` are not equal.

Examples on the sample document:

```text
pointer_get({path:'~/demo.json', pointer:'/server/ports/1'})            → 8081
pointer_get({path:'~/demo.json', pointer:'/features/a~1b'})            → true
pointer_list({path:'~/demo.json', pointer:'/server'})                  → host, ports
pointer_test({path:'~/demo.json', pointer:'/server/host', value:'localhost'}) → match:true
pointer_edit({path:'~/demo.json', pointer:'/server/ports/0', op:'set', value:9090})
pointer_edit({path:'~/demo.json', pointer:'/tags/-', op:'add', value:'offline'})
pointer_edit({path:'~/demo.json', pointer:'/features/debug', op:'remove'})
```

Expected result after the three edits (with `dry_run:false`):

```json
{
  "name": "demo",
  "server": {"host": "localhost", "ports": [9090, 8081]},
  "features": {"a/b": true},
  "tags": ["local", "offline"]
}
```

### Atomic batch with `ops`

`ops` applies several operations in order to an in-memory copy. If one fails, the worker returns an error and **writes nothing**, even if earlier operations succeeded.

```text
pointer_edit({
  path: '~/demo.json',
  ops: [
    {op:'test', pointer:'/name', value:'demo'},
    {op:'set', pointer:'/name', value:'production'},
    {op:'add', pointer:'/features/newFlag', value:false}
  ],
  dry_run: true
})
```

With `dry_run:true` you will see `operations` with the three actions and a `diff` with the changed line block. Switch to `dry_run:false` to write; the `.bak` backup is created just before the write.

### Diff and output

The worker returns:

```text
operations: [{op, pointer, changed}, ...]
diff: {changed, startLine, removedCount, addedCount, removed, added, truncated, contextBefore, contextAfter}
before / after: full text (truncated to 64 KiB with contentTruncated:true)
valueAtPointer: final value at the pointer when there was a single operation
written: true only with dry_run:false and diff.changed
backup: created .bak path, or null
target: written path (path or output)
```

The diff compares **lines**: it computes the common prefix and suffix and shows the changed block with up to 3 context lines. It is a readable summary, not an applicable patch; always use the tools to apply changes.

### Common errors

| Message (ES / EN) | Cause | Fix |
| --- | --- | --- |
| `El puntero debe empezar por /...` | Missing leading `/`. | Use `/a/b` or `''` for the root. |
| `Escape ~ inválido...` | `~2` or a bare `~`. | Escape `~` as `~0` and `/` as `~1`. |
| `No existe la clave intermedia...` | A path token does not exist. | Use `pointer_list` to see real keys. |
| `set requiere un destino existente...` | `set` on a missing key. | Use `op:'add'`. |
| `Token de array inválido...` | Index with leading zeros or non-numeric. | Use `0`, `1`, … or `-` with `add`. |
| `JSON no válido en...` | Input file does not parse. | Fix it first; the skill does not repair syntax. |
| `test falló en...` | Guard mismatch. | Check the value with `pointer_get`. |
| `No se puede eliminar el documento raíz` | `remove` with a root pointer. | Delete a specific key or use `output`. |

### Limits and safety

- Input file: 4 MiB maximum; returned preview: 64 KiB; diff: 40 lines per side; `ops`: 50 operations.
- Only `~/`, `/sdcard/` or `/data/` paths, no `..`, `.json` extension.
- `dry_run` is `true` by default: a call without that field **never writes**.
- `output` writes to another file: the original stays intact and the backup is created on the target.
- No code from the JSON is executed and no text replacement is used: operations work on the parsed tree and it is serialized back with the detected indentation.
