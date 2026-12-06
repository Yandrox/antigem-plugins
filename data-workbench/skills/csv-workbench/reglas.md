# Reglas, diff y errores / Rules, diff and errors

## ES

`csv_transform` aplica una lista de reglas en orden sobre una tabla en memoria. Cada regla ve la cabecera y las filas que dejó la anterior, así que el orden cambia el resultado. Esta página documenta cada regla, los operadores de filtro, los límites, la forma del diff y los errores más comunes.

### Catálogo de reglas

| Regla | Campos | Por defecto | Qué hace |
| --- | --- | --- | --- |
| `rename` | `from`, `to` | — | Renombra una columna. `from` debe existir; `to` no puede chocar con otra columna. |
| `drop` | `columns` | — | Elimina columnas por nombre. No puede dejar la tabla sin columnas. |
| `keep` | `columns` | — | Conserva solo esas columnas, en el orden indicado. |
| `trim` | `columns` (opcional) | todas | Recorta espacios al principio y al final de cada celda. |
| `dedupe` | `keys`, `keep`, `case_sensitive`, `trim`, `skip_empty_keys` | `keep:first`, `case_sensitive:false`, `trim:true`, `skip_empty_keys:false` | Elimina filas con la misma clave compuesta. |
| `filter` | `column`, `operator`, `value`, `case_sensitive`, `negate` | `case_sensitive:false`, `negate:false` | Conserva las filas que cumplen la condición. |
| `split` | `column`, `separator`, `into`, `drop_original`, `trim`, `overflow` | `drop_original:true`, `trim:true`, `overflow:last` | Divide una columna en varias por un separador literal. |
| `combine` | `columns`, `into`, `separator`, `drop_sources`, `skip_empty` | `separator:''`, `drop_sources:true`, `skip_empty:false` | Une varias columnas en una nueva. |
| `drop_empty` | — | — | Elimina filas en las que todas las celdas están vacías o solo tienen espacios. |

Detalles que importan:

- **Nombres de columna.** Se busca el nombre exacto; si no aparece, se prueba sin espacios y luego sin distinguir mayúsculas. Si hay más de una coincidencia sin distinguir mayúsculas, la regla falla por ambigüedad. Los nombres de `columns`, `keys` e `into` no pueden repetirse dentro de la misma regla.
- **`dedupe`.** La clave es la tupla de `keys` en orden. Con `trim:true` se recortan espacios antes de comparar y con `case_sensitive:false` se pasa a minúsculas. `keep:first` conserva la primera aparición y `keep:last` la última. `skip_empty_keys:true` deja pasar sin tocar las filas cuya clave está formada solo por celdas vacías.
- **`split`.** `separator` es texto literal, no expresión regular. Las partes se recortan con `trim:true`. Si hay menos partes que `into`, se rellenan con vacío. Si hay más, `overflow:last` mete el resto unido por el separador en la última columna, `drop` descarta el sobrante y `error` falla indicando la fila. Con `drop_original:false` la columna original se conserva y las nuevas se insertan justo después.
- **`combine`.** Las columnas pueden no ser contiguas. Con `drop_sources:true` desaparecen las columnas de origen y la nueva ocupa la posición de la primera; con `false` la nueva se inserta después de la última de origen. `skip_empty:true` omite las celdas vacías al unir. `into` no puede ser una columna existente ni una de las columnas de origen.
- **`filter`.** `negate:true` invierte el resultado final del operador. `in` y `not_in` aceptan una lista JSON o una cadena con valores separados por `|`. En `gt`, `gte`, `lt` y `lte` se comparan números; una celda vacía o no numérica cuenta como falsa y se avisa al final.
- **Cabeceras.** `header_mode` normaliza antes de aplicar reglas. `slug` pasa a minúsculas, quita acentos y cambia cualquier secuencia no alfanumérica por `_`. Las cabeceras repetidas o vacías se renombran solas.

### Operadores de filtro

| Operador | `value` | Comparación |
| --- | --- | --- |
| `equals` | texto | Igualdad exacta (sin distinguir mayúsculas por defecto). |
| `not_equals` | texto | Desigualdad exacta. |
| `contains` | texto | La celda contiene el texto. |
| `not_contains` | texto | La celda no contiene el texto. |
| `starts_with` | texto | La celda empieza por el texto. |
| `ends_with` | texto | La celda termina por el texto. |
| `regex` | texto | Expresión regular de JavaScript, máx. 200 caracteres; flag `i` salvo `case_sensitive:true`. |
| `empty` | — | La celda, recortada, está vacía. |
| `not_empty` | — | La celda, recortada, no está vacía. |
| `gt`, `gte`, `lt`, `lte` | número | Comparación numérica; los valores no numéricos no cumplen. |
| `in` | lista o `a|b|c` | La celda está en la lista. |
| `not_in` | lista o `a|b|c` | La celda no está en la lista. |

`case_sensitive` solo afecta a comparaciones de texto y a `regex`; `in`/`not_in` recortan espacios y, si `case_sensitive` es false, comparan en minúsculas.

### Diff y respuesta

`csv_transform` devuelve siempre:

| Campo | Contenido |
| --- | --- |
| `headers.normalized` | Cabecera tras `header_mode` y renombrado de repetidas. |
| `headers.after` | Cabecera final tras las reglas. |
| `headers.added` / `headers.removed` | Columnas que aparecen o desaparecen. |
| `diff.changed` | `true` si hay operaciones con efecto, cambio de cabecera, filas descartadas o salida JSON. |
| `diff.rowsBefore` / `rowsAfter` | Filas de datos antes y después. |
| `diff.rowsDropped` | Total de filas descartadas por `dedupe`, `filter` y `drop_empty`. |
| `diff.operations` | Por regla: `index`, `type`, `affected` y `detail`. |
| `diff.droppedSample` | Hasta 5 filas descartadas con `row`, `reason`, `rule` y valores recortados. |
| `diff.sampleBefore` / `sampleAfter` | Hasta 5 filas con su número de línea original. |
| `preview.csv` | Primeras 6 líneas de la salida CSV/TSV, o `null` si la salida es JSON. |
| `preview.json` | Primeras 3 filas de la salida JSON, o `null` si no hay JSON. |
| `formulaRisk` | Celdas y filas de la salida con riesgo de fórmula. |
| `written` | `{output, json}` con lo que realmente se escribió. |
| `backups` | Rutas `.bak` creadas, o `null`. |

`csv_inspect` devuelve `file` (bytes, codificación, delimitador, fin de línea, `sep=`), `headers`, `rows`, `ragged`, `sample`, `columns`, `duplicateRows`, `formulaRisk`, `keys` y `warnings`. Los tipos de columna son `integer`, `number`, `date`, `boolean`, `text` y `empty`; `date` reconoce `AAAA-MM-DD` con hora opcional.

### Límites

| Límite | Valor |
| --- | --- |
| Tamaño de entrada | 16 MiB |
| Tamaño de salida (CSV o JSON) | 32 MiB |
| Filas de datos | 100 000 |
| Columnas | 1 000 |
| Reglas por llamada | 20 |
| Columnas por regla | 100 |
| Columnas de `keys` en `csv_inspect` | 10 |
| Partes de `split` (`into`) | 50 |
| Longitud de una expresión regular | 200 caracteres |
| Columnas perfiladas | 100 |

### Errores frecuentes

| Mensaje (ES/EN) | Causa | Solución |
| --- | --- | --- |
| `La ruta debe empezar por ~/, /sdcard/ o /data/` / `Path must start with ...` | Ruta relativa o de otro sistema. | Usa una ruta absoluta permitida. |
| `debe terminar en .csv o .tsv` / `must end in .csv or .tsv` | Extensión distinta. | Renombra o elige otro archivo. |
| `No existe la columna X` / `Column X does not exist` | Nombre mal escrito o la regla anterior la renombró. | Revisa `headers.after` y el orden de las reglas. |
| `La regla N no puede eliminar todas las columnas` / `cannot drop every column` | `drop`/`keep` deja la tabla vacía. | Conserva al menos una columna. |
| `La regla N split crea una columna existente` / `split creates an existing column` | `into` choca con una columna que se conserva. | Cambia `into` o usa `drop_original:true`. |
| `La fila N produce M partes y split espera K` / `produces M parts and split expects K` | `overflow:error` con más partes que `into`. | Añade columnas a `into` o usa `overflow:last`. |
| `Expresión regular no válida` / `Invalid regular expression` | Patrón con sintaxis incorrecta. | Corrige el patrón; recuerda que es JavaScript. |
| `La regla N dedupe usa keep first o last` / `uses keep first or last` | `keep` distinto. | Usa `first` o `last`. |
| `La salida supera el límite de N bytes` / `Output exceeds the N byte limit` | Resultado demasiado grande. | Divide el CSV o filtra antes. |
| `Comilla sin cerrar en la fila ...` / `Unclosed quote in the row ...` | Comilla doble sin cerrar. | Corrige el archivo; el worker indica la línea. |

### Ejemplos

Quitar duplicados por dos claves y quedarse con la última fila:

```text
{type: 'dedupe', keys: ['email', 'pais'], keep: 'last', case_sensitive: false}
```

Partir un nombre completo conservando el original:

```text
{type: 'split', column: 'nombre_completo', separator: ' ', into: ['nombre', 'apellido'], drop_original: false, overflow: 'last'}
```

Unir dos columnas no contiguas y eliminar las originales:

```text
{type: 'combine', columns: ['nombre', 'apellido'], into: 'nombre_completo', separator: ' ', drop_sources: true}
```

Filtrar por lista y por número:

```text
{type: 'filter', column: 'pais', operator: 'in', value: ['España', 'México', 'Argentina']}
{type: 'filter', column: 'score', operator: 'gte', value: 8}
```

Exportar a JSON conservando el CSV original:

```text
csv_transform({path: '~/datos/clientes.csv', output: '~/datos/clientes-limpio.csv', json_output: '~/datos/clientes.json', dry_run: false})
```

## EN

`csv_transform` applies an ordered list of rules to an in-memory table. Each rule sees the header and rows left by the previous one, so order changes the result. This page documents every rule, the filter operators, the limits, the diff shape and the most common errors.

### Rule catalogue

| Rule | Fields | Defaults | What it does |
| --- | --- | --- | --- |
| `rename` | `from`, `to` | — | Renames a column. `from` must exist; `to` cannot clash with another column. |
| `drop` | `columns` | — | Removes columns by name. Cannot leave the table with no columns. |
| `keep` | `columns` | — | Keeps only those columns, in the given order. |
| `trim` | `columns` (optional) | all | Trims leading and trailing spaces from every cell. |
| `dedupe` | `keys`, `keep`, `case_sensitive`, `trim`, `skip_empty_keys` | `keep:first`, `case_sensitive:false`, `trim:true`, `skip_empty_keys:false` | Drops rows with the same composite key. |
| `filter` | `column`, `operator`, `value`, `case_sensitive`, `negate` | `case_sensitive:false`, `negate:false` | Keeps rows that satisfy the condition. |
| `split` | `column`, `separator`, `into`, `drop_original`, `trim`, `overflow` | `drop_original:true`, `trim:true`, `overflow:last` | Splits one column into several by a literal separator. |
| `combine` | `columns`, `into`, `separator`, `drop_sources`, `skip_empty` | `separator:''`, `drop_sources:true`, `skip_empty:false` | Joins several columns into a new one. |
| `drop_empty` | — | — | Drops rows where every cell is empty or whitespace. |

Details that matter:

- **Column names.** The exact name is looked up first; then without surrounding spaces, then case-insensitively. If a case-insensitive lookup matches more than one column, the rule fails as ambiguous. Names inside `columns`, `keys` and `into` cannot repeat within the same rule.
- **`dedupe`.** The key is the tuple of `keys` in order. `trim:true` trims spaces before comparing and `case_sensitive:false` lowercases. `keep:first` keeps the first occurrence and `keep:last` the last. `skip_empty_keys:true` passes through rows whose key is made only of empty cells.
- **`split`.** `separator` is literal text, not a regular expression. Parts are trimmed with `trim:true`. Fewer parts than `into` are padded with empty values. More parts are handled by `overflow`: `last` folds the rest into the last column joined by the separator, `drop` discards the surplus and `error` fails with the row. With `drop_original:false` the original column is kept and the new ones are inserted right after it.
- **`combine`.** Columns may be non-contiguous. With `drop_sources:true` the source columns disappear and the new one takes the first source position; with `false` it is inserted after the last source. `skip_empty:true` omits empty cells when joining. `into` cannot be an existing column or one of the sources.
- **`filter`.** `negate:true` flips the final operator result. `in` and `not_in` accept a JSON list or a `|`-separated string. `gt`, `gte`, `lt` and `lte` compare numbers; an empty or non-numeric cell counts as false and is reported in the warnings.
- **Headers.** `header_mode` normalizes before rules run. `slug` lowercases, strips accents and turns any non-alphanumeric run into `_`. Repeated or empty headers are renamed automatically.

### Filter operators

| Operator | `value` | Comparison |
| --- | --- | --- |
| `equals` | text | Exact equality (case-insensitive by default). |
| `not_equals` | text | Exact inequality. |
| `contains` | text | The cell contains the text. |
| `not_contains` | text | The cell does not contain the text. |
| `starts_with` | text | The cell starts with the text. |
| `ends_with` | text | The cell ends with the text. |
| `regex` | text | JavaScript regular expression, max 200 characters; `i` flag unless `case_sensitive:true`. |
| `empty` | — | The trimmed cell is empty. |
| `not_empty` | — | The trimmed cell is not empty. |
| `gt`, `gte`, `lt`, `lte` | number | Numeric comparison; non-numeric values do not match. |
| `in` | list or `a|b|c` | The cell is in the list. |
| `not_in` | list or `a|b|c` | The cell is not in the list. |

`case_sensitive` only affects text comparisons and `regex`; `in`/`not_in` trim spaces and, when `case_sensitive` is false, compare lowercased.

### Diff and response

`csv_transform` always returns:

| Field | Content |
| --- | --- |
| `headers.normalized` | Header after `header_mode` and duplicate renaming. |
| `headers.after` | Final header after rules. |
| `headers.added` / `headers.removed` | Columns that appear or disappear. |
| `diff.changed` | `true` if any operation had an effect, the header changed, rows were dropped or JSON is produced. |
| `diff.rowsBefore` / `rowsAfter` | Data rows before and after. |
| `diff.rowsDropped` | Total rows dropped by `dedupe`, `filter` and `drop_empty`. |
| `diff.operations` | Per rule: `index`, `type`, `affected` and `detail`. |
| `diff.droppedSample` | Up to 5 dropped rows with `row`, `reason`, `rule` and trimmed values. |
| `diff.sampleBefore` / `sampleAfter` | Up to 5 rows with their original line number. |
| `preview.csv` | First 6 lines of CSV/TSV output, or `null` when the output is JSON. |
| `preview.json` | First 3 rows of JSON output, or `null` when there is no JSON. |
| `formulaRisk` | Cells and rows in the output with formula risk. |
| `written` | `{output, json}` with what was actually written. |
| `backups` | `.bak` paths created, or `null`. |

`csv_inspect` returns `file` (bytes, encoding, delimiter, line ending, `sep=`), `headers`, `rows`, `ragged`, `sample`, `columns`, `duplicateRows`, `formulaRisk`, `keys` and `warnings`. Column types are `integer`, `number`, `date`, `boolean`, `text` and `empty`; `date` recognizes `YYYY-MM-DD` with optional time.

### Limits

| Limit | Value |
| --- | --- |
| Input size | 16 MiB |
| Output size (CSV or JSON) | 32 MiB |
| Data rows | 100,000 |
| Columns | 1,000 |
| Rules per call | 20 |
| Columns per rule | 100 |
| `keys` columns in `csv_inspect` | 10 |
| `split` parts (`into`) | 50 |
| Regular expression length | 200 characters |
| Profiled columns | 100 |

### Common errors

| Message (ES/EN) | Cause | Fix |
| --- | --- | --- |
| `Path must start with ~/, /sdcard/ or /data/` | Relative or foreign path. | Use an allowed absolute path. |
| `must end in .csv or .tsv` | Different extension. | Rename or choose another file. |
| `Column X does not exist` | Misspelled name or renamed by a previous rule. | Check `headers.after` and the rule order. |
| `cannot drop every column` | `drop`/`keep` leaves an empty table. | Keep at least one column. |
| `split creates an existing column` | `into` clashes with a kept column. | Change `into` or use `drop_original:true`. |
| `produces M parts and split expects K` | `overflow:error` with more parts than `into`. | Add columns to `into` or use `overflow:last`. |
| `Invalid regular expression` | Pattern with invalid syntax. | Fix the pattern; it is JavaScript syntax. |
| `uses keep first or last` | `keep` is something else. | Use `first` or `last`. |
| `Output exceeds the N byte limit` | Result too large. | Split the CSV or filter first. |
| `Unclosed quote in the row ...` | Unclosed double quote. | Fix the file; the worker reports the line. |

### Examples

Drop duplicates by two keys, keeping the last row:

```text
{type: 'dedupe', keys: ['email', 'country'], keep: 'last', case_sensitive: false}
```

Split a full name while keeping the original:

```text
{type: 'split', column: 'full_name', separator: ' ', into: ['first', 'last'], drop_original: false, overflow: 'last'}
```

Combine two non-contiguous columns and remove the sources:

```text
{type: 'combine', columns: ['first', 'last'], into: 'full_name', separator: ' ', drop_sources: true}
```

Filter by list and by number:

```text
{type: 'filter', column: 'country', operator: 'in', value: ['Spain', 'Mexico', 'Argentina']}
{type: 'filter', column: 'score', operator: 'gte', value: 8}
```

Export to JSON while keeping the original CSV:

```text
csv_transform({path: '~/data/customers.csv', output: '~/data/customers-clean.csv', json_output: '~/data/customers.json', dry_run: false})
```
