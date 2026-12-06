---
name: Mesa de trabajo CSV / CSV Workbench
description: ES: Limpia y transforma CSV/TSV locales con reglas declarativas: normaliza cabeceras, deduplica por clave, divide y combina columnas, filtra filas, convierte a JSON y muestra un diff antes de escribir; vista previa y backup por defecto, sin red. EN: Clean and transform local CSV/TSV files with declarative rules: normalize headers, deduplicate by key, split and combine columns, filter rows, convert to JSON and show a diff before writing; preview and backup by default, offline.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `data-workbench` (Data Workbench). / This skill is now part of the unified `data-workbench` plugin (Data Workbench).

# Mesa de trabajo CSV / CSV Workbench

## ES

Un CSV real llega con cabeceras repetidas, espacios invisibles, filas de más o de menos, comas dentro de comillas y duplicados. Editarlo a mano en una hoja de cálculo mezcla formato y datos. Esta skill aplica **reglas declarativas en memoria**, muestra qué cambia y solo escribe cuando se lo pides. No usa red, no sube datos y no toca archivos que no sean el origen y los destinos indicados.

**Cómo funciona:** el worker lee el archivo como bytes, detecta BOM y codificación, elige el delimitador (directiva `sep=`, sniffing entre coma, punto y coma, tabulador y barra), parsea comillas y saltos de línea dentro de campos, normaliza la cabecera y aplica las reglas en orden. Después construye el diff y, con `dry_run:false`, escribe CSV/TSV y/o JSON creando `<destino>.bak` si el archivo ya existía.

### Cuándo usarla

- Unir exportaciones con cabeceras distintas (`Nombre`, `nombre`, ` name `) antes de analizarlas.
- Quitar duplicados por correo, teléfono o una clave compuesta conservando la primera o la última fila.
- Separar `Ciudad, País` o `Nombre Apellido` en columnas limpias; unir nombre y apellido en una sola.
- Filtrar filas por texto, lista, expresión regular o comparación numérica.
- Convertir un CSV a JSON para una mini app sin escribir un script.
- Revisar comas, comillas, BOM, saltos `\r\n` y filas irregulares antes de importar.
- Detectar celdas que una hoja de cálculo interpretaría como fórmulas (`=`, `+`, `-`, `@`).

### Tools

| Tool | Qué hace | Escribe |
| --- | --- | --- |
| `csv_inspect` | Analiza y perfila el archivo: codificación, delimitador, filas, columnas, cabeceras, duplicados, irregulares, muestra y avisos. | No |
| `csv_transform` | Aplica reglas, devuelve operaciones, muestras y diff; escribe con `dry_run:false`. | Solo con `dry_run:false` |

### Flujo de trabajo

1. **Pide la ruta.** Debe ser `.csv` o `.tsv` y empezar por `~/`, `/sdcard/` o `/data/`. No inventes la ruta ni el delimitador.
2. **Inspecciona primero.** Llama a `csv_inspect` con `path` y, si quieres, `keys` con las columnas que deberían ser únicas. Revisa `headers`, `ragged`, `duplicateRows`, `keys`, `columns`, `formulaRisk` y `warnings`.
3. **Propón reglas cortas.** Empieza por `trim` y `rename`/`drop`, luego `dedupe`, después `split`/`combine` y al final `filter`. El orden importa: cada regla ve el resultado de la anterior.
4. **Previsualiza siempre.** `csv_transform` con `dry_run:true` (por defecto) devuelve `diff` con filas antes/después, operaciones, filas descartadas y muestras. Comprueba que los números cuadran.
5. **Escribe solo si el usuario lo pide.** Repite con `dry_run:false` y, si quieres conservar el original, `output:'...csv'` o `json_output:'...json'`. Sin `output`, escribe en el mismo archivo.
6. **Verifica.** Vuelve a llamar a `csv_inspect` sobre el resultado y confirma filas, columnas y avisos.
7. **Informa** de rutas escritas, filas antes/después, filas descartadas, columnas añadidas o quitadas y cualquier aviso de fórmulas o codificación.

### Ejemplo

```text
csv_inspect({path: '~/datos/clientes.csv', keys: ['email']})
```

```text
csv_transform({
  path: '~/datos/clientes.csv',
  header_mode: 'slug',
  rules: [
    {type: 'trim'},
    {type: 'dedupe', keys: ['email'], keep: 'first'},
    {type: 'split', column: 'ciudad', separator: ',', into: ['ciudad', 'pais'], overflow: 'last'},
    {type: 'filter', column: 'score', operator: 'gte', value: 8}
  ],
  output: '~/datos/clientes-limpio.csv',
  json_output: '~/datos/clientes-limpio.json',
  dry_run: true
})
```

La vista previa devuelve algo así (los valores dependen del archivo):

```json
{
  "tool": "csv_transform",
  "dry_run": true,
  "format": "csv",
  "headers": {"normalized": ["nombre", "email", "score", "ciudad"], "after": ["nombre", "email", "score", "ciudad", "pais"], "added": ["pais"], "removed": []},
  "diff": {"changed": true, "rowsBefore": 1200, "rowsAfter": 1140, "rowsDropped": 62, "columnsBefore": 4, "columnsAfter": 5},
  "preview": {"csv": "nombre,email,score,ciudad,pais\nAna,ana@example.com,10,Madrid,España\n", "json": null},
  "written": {"output": false, "json": false},
  "message": "Vista previa: 1200 filas y 4 columnas -> 1140 filas y 5 columnas; no se escribió nada / Preview: ..."
}
```

Con `dry_run:false` se escriben los destinos y se devuelven `written`, `backups` y el mismo diff.

### Reglas

- La entrada debe existir, ser `.csv` o `.tsv`, pesar 16 MiB o menos y estar bajo `~/`, `/sdcard/` o `/data/`; no se aceptan rutas con `..`.
- El parser respeta comillas dobles, comillas escapadas (`""`), delimitadores y saltos de línea dentro de campos. Las líneas totalmente vacías se omiten y se informan; un carácter inesperado tras cerrar una comilla es un error con número de línea.
- `header_mode` por defecto es `trim`. `on_ragged` por defecto es `pad`: las filas cortas se rellenan y los campos extra no vacíos crean columnas `column_N`; con `truncate` se cortan y con `error` se rechaza la primera fila irregular.
- Las cabeceras repetidas o vacías se renombran de forma determinista (`name`, `name_2`, `column_3`) y se avisa.
- `dedupe` compara la clave formada por `keys`, recortando espacios y sin distinguir mayúsculas por defecto; `keep` es `first` o `last` y `skip_empty_keys` deja intactas las filas con clave vacía.
- `filter` admite `equals`, `not_equals`, `contains`, `not_contains`, `starts_with`, `ends_with`, `regex`, `empty`, `not_empty`, `gt`, `gte`, `lt`, `lte`, `in` y `not_in`. `in`/`not_in` aceptan lista o valores separados por `|`. En comparaciones numéricas, un valor no numérico cuenta como falso y genera aviso.
- `split` necesita un `separator` no vacío; con más partes que `into`, `overflow` decide: `last` (por defecto) mete el resto en la última columna, `drop` las descarta y `error` falla indicando la fila.
- `combine` une columnas aunque no sean contiguas; `drop_sources` (por defecto true) sustituye las columnas de origen por la nueva en la posición de la primera.
- `dry_run` es `true` por defecto: sin `dry_run:false` no se escribe nada. `backup` es `true` por defecto y crea `<destino>.bak` antes de sobrescribir.
- `output` puede terminar en `.csv`, `.tsv` o `.json`; `json_output` solo en `.json`. No pueden ser la misma ruta.
- El worker avisa si la salida deja celdas que empiezan por `=`, `+`, `-`, `@` o tabulador (riesgo de fórmula), si no quedan filas o si la codificación se decodificó con reserva.
- Todo ocurre en el dispositivo: sin subir datos, sin API keys y sin servicios remotos.

Lee `reglas.md` para el catálogo completo de reglas, los operadores de filtro, los límites, la forma exacta del diff y los errores más comunes.

## EN

A real CSV arrives with repeated headers, invisible spaces, rows with too many or too few fields, commas inside quotes and duplicates. Editing it by hand in a spreadsheet mixes formatting and data. This skill applies **declarative rules in memory**, shows what changes and writes only when you ask. It uses no network, never uploads data and touches only the source and the given destinations.

**How it works:** the worker reads the file as bytes, detects the BOM and encoding, picks the delimiter (`sep=` directive, then sniffing comma, semicolon, tab and pipe), parses quotes and newlines inside fields, normalizes the header and applies the rules in order. It then builds the diff and, with `dry_run:false`, writes CSV/TSV and/or JSON, creating `<target>.bak` when the file already existed.

### When to use it

- Merge exports with different headers (`Name`, `name`, ` name `) before analyzing them.
- Drop duplicates by email, phone or a composite key, keeping the first or the last row.
- Split `City, Country` or `First Last` into clean columns; combine first and last name into one.
- Filter rows by text, list, regular expression or numeric comparison.
- Convert a CSV to JSON for a mini app without writing a script.
- Review commas, quotes, BOM, `\r\n` line endings and ragged rows before importing.
- Detect cells a spreadsheet would treat as formulas (`=`, `+`, `-`, `@`).

### Tools

| Tool | What it does | Writes |
| --- | --- | --- |
| `csv_inspect` | Analyzes and profiles the file: encoding, delimiter, rows, columns, headers, duplicates, ragged rows, sample and warnings. | No |
| `csv_transform` | Applies rules, returns operations, samples and a diff; writes with `dry_run:false`. | Only with `dry_run:false` |

### Workflow

1. **Ask for the path.** It must be `.csv` or `.tsv` and start with `~/`, `/sdcard/` or `/data/`. Do not invent the path or the delimiter.
2. **Inspect first.** Call `csv_inspect` with `path` and, if useful, `keys` with the columns that should be unique. Review `headers`, `ragged`, `duplicateRows`, `keys`, `columns`, `formulaRisk` and `warnings`.
3. **Propose short rules.** Start with `trim` and `rename`/`drop`, then `dedupe`, then `split`/`combine`, and `filter` last. Order matters: each rule sees the result of the previous one.
4. **Always preview.** `csv_transform` with `dry_run:true` (default) returns a `diff` with rows before/after, operations, dropped rows and samples. Check that the numbers add up.
5. **Write only when the user asks.** Repeat with `dry_run:false` and, to keep the original, `output:'...csv'` or `json_output:'...json'`. Without `output`, it writes to the same file.
6. **Verify.** Call `csv_inspect` again on the result and confirm rows, columns and warnings.
7. **Report** written paths, rows before/after, dropped rows, added or removed columns and any formula or encoding warnings.

### Example

```text
csv_inspect({path: '~/data/customers.csv', keys: ['email']})
```

```text
csv_transform({
  path: '~/data/customers.csv',
  header_mode: 'slug',
  rules: [
    {type: 'trim'},
    {type: 'dedupe', keys: ['email'], keep: 'first'},
    {type: 'split', column: 'city', separator: ',', into: ['city', 'country'], overflow: 'last'},
    {type: 'filter', column: 'score', operator: 'gte', value: 8}
  ],
  output: '~/data/customers-clean.csv',
  json_output: '~/data/customers-clean.json',
  dry_run: true
})
```

The preview returns something like this (values depend on the file):

```json
{
  "tool": "csv_transform",
  "dry_run": true,
  "format": "csv",
  "headers": {"normalized": ["name", "email", "score", "city"], "after": ["name", "email", "score", "city", "country"], "added": ["country"], "removed": []},
  "diff": {"changed": true, "rowsBefore": 1200, "rowsAfter": 1140, "rowsDropped": 62, "columnsBefore": 4, "columnsAfter": 5},
  "preview": {"csv": "name,email,score,city,country\nAna,ana@example.com,10,Madrid,Spain\n", "json": null},
  "written": {"output": false, "json": false},
  "message": "Preview: 1200 rows and 4 columns -> 1140 rows and 5 columns; nothing was written"
}
```

With `dry_run:false` the destinations are written and `written`, `backups` and the same diff are returned.

### Rules

- The input must exist, be `.csv` or `.tsv`, weigh 16 MiB or less and live under `~/`, `/sdcard/` or `/data/`; paths with `..` are rejected.
- The parser honours double quotes, escaped quotes (`""`), delimiters and newlines inside fields. Fully blank lines are skipped and reported; an unexpected character after a closing quote is an error with a line number.
- `header_mode` defaults to `trim`. `on_ragged` defaults to `pad`: short rows are padded and non-empty extra fields create `column_N` columns; `truncate` cuts them and `error` rejects the first ragged row.
- Repeated or empty headers are renamed deterministically (`name`, `name_2`, `column_3`) with a warning.
- `dedupe` compares the key built from `keys`, trimming spaces and ignoring case by default; `keep` is `first` or `last` and `skip_empty_keys` leaves rows with an empty key untouched.
- `filter` supports `equals`, `not_equals`, `contains`, `not_contains`, `starts_with`, `ends_with`, `regex`, `empty`, `not_empty`, `gt`, `gte`, `lt`, `lte`, `in` and `not_in`. `in`/`not_in` accept a list or `|`-separated values. In numeric comparisons, a non-numeric value counts as false and raises a warning.
- `split` needs a non-empty `separator`; with more parts than `into`, `overflow` decides: `last` (default) folds the rest into the last column, `drop` discards them and `error` fails with the row.
- `combine` joins columns even when they are not contiguous; `drop_sources` (default true) replaces the source columns with the new one at the first source position.
- `dry_run` is `true` by default: nothing is written without `dry_run:false`. `backup` is `true` by default and creates `<target>.bak` before overwriting.
- `output` may end in `.csv`, `.tsv` or `.json`; `json_output` only in `.json`. They cannot be the same path.
- The worker warns when the output leaves cells starting with `=`, `+`, `-`, `@` or a tab (formula risk), when no rows remain or when the encoding was decoded with a fallback.
- Everything happens on the device: no data uploads, no API keys and no remote services.

Read `reglas.md` for the full rule catalogue, filter operators, limits, the exact diff shape and the most common errors.
