# Formatos de fixtures / Fixture formats

## ES

### Campos del spec

Cada entrada de `fields` es un objeto. `name` y `type` son obligatorios; el nombre debe empezar por letra o `_` y contener solo letras, números o `_` (para que sirva también en SQL).

| Propiedad | Tipos | Por defecto | Significado |
| --- | --- | --- | --- |
| `name` | todos | — | Nombre de columna, sin espacios ni guiones. |
| `type` | todos | — | `int`, `float`, `string`, `bool`, `date`, `enum`, `email`, `uuid` o `null`. |
| `min`, `max` | `int`, `float`, `date` | 0-1000 / 0-1 / 2020-01-01 a 2026-12-31 | Límites inclusivos. En `date` son fechas ISO `AAAA-MM-DD`. |
| `values` | `enum` | — | Array no vacío de valores posibles. |
| `length` | `string`, `email` | 12 | Longitud de la parte aleatoria. |
| `minLength`, `maxLength` | `string`, `email` | `length` | Si se dan, la longitud se elige entre ambos. |
| `prefix` | `string`, `email` | `''` | Texto fijo delante de la parte aleatoria. |
| `precision` | `float` | 2 | Decimales, entre 0 y 6. |
| `domains` | `email` | `["example.test"]` | Dominios entre los que se elige. |
| `nullable` | todos excepto `null` | `false` | Permite `null` en casos límite y según `null_rate`. |
| `unique` | todos | `false` | Evita repetir valores; ver reglas abajo. |

`type: "null"` genera siempre `null` y sirve para probar manejo de vacíos.

### Relaciones

`relations` es una lista de copias de valores:

```json
[
  {"field": "owner_id", "from": "id"},
  {"field": "status", "pool": ["open", "closed"]}
]
```

- `from` copia un valor aleatorio de otra columna **ya generada**; esa columna debe declararse antes en `fields`.
- `pool` copia un valor aleatorio de una lista fija.
- El campo destino debe existir en `fields`. Los campos con relación no reciben casos límite propios: heredan los de su origen.

### Ejemplo completo

```json
{
  "seed": "pedidos-v1",
  "format": "json",
  "count": 6,
  "table": "pedidos",
  "fields": [
    {"name": "id", "type": "int", "min": 1, "max": 1000, "unique": true},
    {"name": "email", "type": "email", "domains": ["example.test"], "unique": true, "nullable": true},
    {"name": "status", "type": "enum", "values": ["pending", "done", "cancelled"]},
    {"name": "total", "type": "float", "min": 0, "max": 500, "precision": 2},
    {"name": "created_at", "type": "date", "min": "2025-01-01", "max": "2026-12-31"},
    {"name": "owner_id", "type": "int", "min": 1, "max": 10}
  ],
  "relations": [{"field": "owner_id", "from": "id"}],
  "edge_cases": true,
  "output": "~/fixtures/pedidos.json",
  "dry_run": false
}
```

Pasa cada clave de nivel superior como argumento de `fixture_generate`. Con `dry_run:true` (por defecto) no se escribe nada.

### Formatos de salida

**JSON:** array de objetos con las claves en el orden del spec.

```json
[{"id":1,"email":"kq9@example.test","status":"pending","total":0,"created_at":"2025-01-01","owner_id":1}]
```

**CSV:** cabecera con los nombres y una fila por objeto. `null` se escribe vacío, los booleanos como `true`/`false` y los valores con coma, comilla o salto de línea se entrecomillan según RFC 4180 (`"` se duplica).

```csv
id,email,status,total,created_at,owner_id
1,kq9@example.test,pending,0,2025-01-01,1
```

**SQL:** comentario con semilla y huella, y un `INSERT` con identificadores entre comillas dobles. Números sin comillas, `NULL` para nulos, `TRUE`/`FALSE` para booleanos y comillas simples duplicadas en texto.

```sql
-- test-fixture-forge | seed: pedidos-v1 | rows: 6 | fingerprint: <64 hex>
INSERT INTO "pedidos" ("id", "email", "status") VALUES
(1, 'kq9@example.test', 'pending'),
(2, NULL, 'done');
```

### Receta `.fixture.json`

Se escribe junto al archivo de datos cuando `dry_run:false` (por defecto en `<output>.fixture.json`):

```json
{
  "version": 1,
  "tool": "test-fixture-forge",
  "createdAt": "2026-11-30T12:00:00.000Z",
  "seed": "pedidos-v1",
  "format": "json",
  "count": 6,
  "table": "pedidos",
  "fields": [],
  "relations": [],
  "edge_cases": true,
  "null_rate": 0,
  "fingerprint": "<64 hex>",
  "output": "~/fixtures/pedidos.json",
  "bytes": 1234
}
```

- `fingerprint` es SHA-256 de las filas canónicas (JSON compacto con las claves en orden de spec), **no del archivo formateado**: las mismas filas en JSON, CSV o SQL comparten huella.
- `createdAt` es solo metadato; no afecta a la huella.
- `fixture_verify({recipe})` lee esta receta, regenera las filas y compara huella y, si `output` existe, el contenido del archivo. Devuelve `deterministic`, `fileMatches` y `fingerprintActual`.

### Límites y avisos

| Límite | Valor |
| --- | --- |
| Filas | 1-1000 (por defecto 20). |
| Campos | 1-30. |
| Salida | 2 MiB como máximo. |
| Contenido devuelto | 64 KiB; si se excede, `contentTruncated: true` y conviene escribir a archivo. |
| Vista previa | 1-20 filas (por defecto 5). |
| `null_rate` | 0-0.5 (por defecto 0). |

Si un campo `unique` se queda sin valores posibles, el worker falla con `UNIQUE_RANGE_EXHAUSTED`. Si una relación apunta a un campo ausente o posterior, falla con `RELATION_SOURCE_INVALID`. Las rutas deben empezar por `~/`, `/sdcard/` o `/data/` y no contener `..`.

## EN

### Spec fields

Each `fields` entry is an object. `name` and `type` are required; the name must start with a letter or `_` and contain only letters, numbers or `_` (so it also works in SQL).

| Property | Types | Default | Meaning |
| --- | --- | --- | --- |
| `name` | all | — | Column name, no spaces or dashes. |
| `type` | all | — | `int`, `float`, `string`, `bool`, `date`, `enum`, `email`, `uuid` or `null`. |
| `min`, `max` | `int`, `float`, `date` | 0-1000 / 0-1 / 2020-01-01 to 2026-12-31 | Inclusive bounds. For `date`, ISO dates `YYYY-MM-DD`. |
| `values` | `enum` | — | Non-empty array of possible values. |
| `length` | `string`, `email` | 12 | Length of the random part. |
| `minLength`, `maxLength` | `string`, `email` | `length` | When given, length is chosen between both. |
| `prefix` | `string`, `email` | `''` | Fixed text in front of the random part. |
| `precision` | `float` | 2 | Decimal places, 0 to 6. |
| `domains` | `email` | `["example.test"]` | Domains to choose from. |
| `nullable` | all except `null` | `false` | Allows `null` in edge cases and per `null_rate`. |
| `unique` | all | `false` | Avoids repeated values; see rules below. |

`type: "null"` always generates `null`; useful for testing empty handling.

### Relations

`relations` is a list of value copies:

```json
[
  {"field": "owner_id", "from": "id"},
  {"field": "status", "pool": ["open", "closed"]}
]
```

- `from` copies a random value from another **already generated** column; that column must appear earlier in `fields`.
- `pool` copies a random value from a fixed list.
- The destination field must exist in `fields`. Relation fields get no edge cases of their own: they inherit them from the source.

### Full example

```json
{
  "seed": "orders-v1",
  "format": "json",
  "count": 6,
  "table": "orders",
  "fields": [
    {"name": "id", "type": "int", "min": 1, "max": 1000, "unique": true},
    {"name": "email", "type": "email", "domains": ["example.test"], "unique": true, "nullable": true},
    {"name": "status", "type": "enum", "values": ["pending", "done", "cancelled"]},
    {"name": "total", "type": "float", "min": 0, "max": 500, "precision": 2},
    {"name": "created_at", "type": "date", "min": "2025-01-01", "max": "2026-12-31"},
    {"name": "owner_id", "type": "int", "min": 1, "max": 10}
  ],
  "relations": [{"field": "owner_id", "from": "id"}],
  "edge_cases": true,
  "output": "~/fixtures/orders.json",
  "dry_run": false
}
```

Pass each top-level key as an argument to `fixture_generate`. With `dry_run:true` (the default) nothing is written.

### Output formats

**JSON:** array of objects with keys in spec order.

```json
[{"id":1,"email":"kq9@example.test","status":"pending","total":0,"created_at":"2025-01-01","owner_id":1}]
```

**CSV:** header with the names and one row per object. `null` is empty, booleans are `true`/`false`, and values with commas, quotes or newlines are quoted per RFC 4180 (`"` is doubled).

```csv
id,email,status,total,created_at,owner_id
1,kq9@example.test,pending,0,2025-01-01,1
```

**SQL:** a comment with seed and fingerprint, and one `INSERT` with double-quoted identifiers. Numbers unquoted, `NULL` for nulls, `TRUE`/`FALSE` for booleans and doubled single quotes in text.

```sql
-- test-fixture-forge | seed: orders-v1 | rows: 6 | fingerprint: <64 hex>
INSERT INTO "orders" ("id", "email", "status") VALUES
(1, 'kq9@example.test', 'pending'),
(2, NULL, 'done');
```

### `.fixture.json` recipe

Written next to the data file when `dry_run:false` (by default `<output>.fixture.json`):

```json
{
  "version": 1,
  "tool": "test-fixture-forge",
  "createdAt": "2026-11-30T12:00:00.000Z",
  "seed": "orders-v1",
  "format": "json",
  "count": 6,
  "table": "orders",
  "fields": [],
  "relations": [],
  "edge_cases": true,
  "null_rate": 0,
  "fingerprint": "<64 hex>",
  "output": "~/fixtures/orders.json",
  "bytes": 1234
}
```

- `fingerprint` is the SHA-256 of the canonical rows (compact JSON with keys in spec order), **not of the formatted file**: the same rows in JSON, CSV or SQL share the fingerprint.
- `createdAt` is metadata only; it does not affect the fingerprint.
- `fixture_verify({recipe})` reads the recipe, regenerates the rows and compares fingerprint and, when `output` exists, the file contents. It returns `deterministic`, `fileMatches` and `fingerprintActual`.

### Limits and warnings

| Limit | Value |
| --- | --- |
| Rows | 1-1000 (default 20). |
| Fields | 1-30. |
| Output | 2 MiB maximum. |
| Returned content | 64 KiB; if exceeded, `contentTruncated: true` and writing to file is recommended. |
| Preview | 1-20 rows (default 5). |
| `null_rate` | 0-0.5 (default 0). |

If a `unique` field runs out of possible values, the worker fails with `UNIQUE_RANGE_EXHAUSTED`. If a relation points to a missing or later field, it fails with `RELATION_SOURCE_INVALID`. Paths must start with `~/`, `/sdcard/` or `/data/` and contain no `..`.
