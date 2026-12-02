# Rejillas, frames y JSON / Grids, frames and JSON

## ES

El worker `sprite_split` acepta dos formas de describir un corte: una **rejilla uniforme** (`grid`) o una **lista explícita de frames** (`frames`). En ambos casos mide la imagen real antes de validar y devuelve un documento JSON con el mismo formato.

### Rejilla (`grid`)

| Campo | Tipo | Obligatorio | Por defecto | Significado |
| --- | --- | --- | --- | --- |
| `columns` | entero 1–128 | Sí | — | Columnas de celdas. |
| `rows` | entero 1–128 | Sí | — | Filas de celdas. |
| `cell_width` | entero ≥ 1 | Sí | — | Ancho de cada celda en píxeles. |
| `cell_height` | entero ≥ 1 | Sí | — | Alto de cada celda en píxeles. |
| `offset_x` | entero ≥ 0 | No | 0 | Margen izquierdo antes de la primera columna. |
| `offset_y` | entero ≥ 0 | No | 0 | Margen superior antes de la primera fila. |
| `gap_x` | entero ≥ 0 | No | 0 | Separación horizontal entre celdas. |
| `gap_y` | entero ≥ 0 | No | 0 | Separación vertical entre celdas. |
| `duration` | número ≥ 0 | No | 0 | Duración de cada frame en segundos. |
| `prefix` | texto seguro | No | `frame` | Prefijo de los nombres. |

La geometría de la celda `(fila, columna)` es:

```text
x = offset_x + columna * (cell_width + gap_x)
y = offset_y + fila * (cell_height + gap_y)
ancho = cell_width
alto  = cell_height
```

El tamaño ocupado por la rejilla es:

```text
ancho_ocupado  = offset_x + columns * cell_width  + (columns - 1) * gap_x
alto_ocupado   = offset_y + rows    * cell_height + (rows - 1)    * gap_y
```

Si `ancho_ocupado > image.width` o `alto_ocupado > image.height`, la llamada falla: preferimos un error claro a recortar frames incompletos. Si la rejilla cabe pero no cubre toda la hoja, se añade un aviso en `warnings`.

Ejemplo de rejilla 4×2 con celdas de 128×128, sin márgenes:

```json
{
  "columns": 4,
  "rows": 2,
  "cell_width": 128,
  "cell_height": 128,
  "duration": 0.1,
  "prefix": "hero"
}
```

Nombres generados: `hero-0-0`, `hero-0-1`, …, `hero-1-3`.

### Lista de frames (`frames`)

Cada frame describe un rectángulo arbitrario. Es útil para atlas irregulares o para renombrar animaciones.

| Campo | Tipo | Obligatorio | Por defecto | Significado |
| --- | --- | --- | --- | --- |
| `name` | texto seguro | No | `frame-<índice>` | Nombre único del frame. |
| `x` | entero ≥ 0 | Sí | — | Coordenada X dentro de la hoja. |
| `y` | entero ≥ 0 | Sí | — | Coordenada Y dentro de la hoja. |
| `width` | entero ≥ 1 | Sí | — | Ancho del rectángulo. |
| `height` | entero ≥ 1 | Sí | — | Alto del rectángulo. |
| `duration` | número ≥ 0 | No | 0 | Duración en segundos. |

Condiciones que se validan:

- `x + width <= image.width` y `y + height <= image.height`.
- Nombres únicos; no se permiten dos frames con el mismo `name`.
- `name` cumple `^[A-Za-z0-9][A-Za-z0-9._-]*$` y tiene 80 caracteres como máximo.
- Entre 1 y 500 frames.

Ejemplo:

```json
[
  {"name": "idle-0", "x": 0,   "y": 0, "width": 64, "height": 64, "duration": 0.20},
  {"name": "idle-1", "x": 64,  "y": 0, "width": 64, "height": 64, "duration": 0.20},
  {"name": "run-0",  "x": 128, "y": 0, "width": 96, "height": 64, "duration": 0.08},
  {"name": "jump-0", "x": 0,   "y": 64, "width": 96, "height": 64, "duration": 0.12}
]
```

### Documento JSON generado

```json
{
  "tool": "sprite-sheet-cutter",
  "schema_version": 1,
  "sheet": "~/sprites/hero.png",
  "image": {"width": 512, "height": 256, "format": "png", "bytes": 18342},
  "grid": {
    "columns": 4, "rows": 2,
    "cell_width": 128, "cell_height": 128,
    "offset_x": 0, "offset_y": 0,
    "gap_x": 0, "gap_y": 0,
    "duration": 0.1, "prefix": "hero"
  },
  "frameCount": 8,
  "totalDuration": 0.8,
  "frames": [
    {"name": "hero-0-0", "rect": {"x": 0, "y": 0, "width": 128, "height": 128}, "duration": 0.1}
  ]
}
```

Cuando la entrada es una lista `frames`, `grid` es `null`. `image.bytes` es el tamaño real del archivo. `totalDuration` suma las duraciones y se redondea a milisegundos.

La respuesta de la tool incluye además:

```text
frames             primeros 20 frames (vista previa)
previewTruncated   true si hay más de 20
content            JSON completo serializado (recortado a 64 KiB)
contentTruncated   true si la vista previa textual se recortó
warnings           avisos no fatales (rejilla que no cubre, duraciones 0)
output / dry_run / written / backup
```

### Tres cortes típicos

**Tira horizontal.** Un personaje en una fila de 6 frames de 64×64:

```text
sprite_split({
  sheet: '~/sprites/player.png',
  grid: {columns: 6, rows: 1, cell_width: 64, cell_height: 64, duration: 0.08, prefix: 'walk'}
})
```

**Rejilla con separación.** 5 columnas, 3 filas, celdas 48×48, 2 px entre celdas y 4 px de margen:

```text
sprite_split({
  sheet: '~/sprites/tiles.png',
  grid: {columns: 5, rows: 3, cell_width: 48, cell_height: 48,
         offset_x: 4, offset_y: 4, gap_x: 2, gap_y: 2, prefix: 'tile'}
})
```

**Atlas irregular.** Cada animación tiene su propio rectángulo y duración:

```text
sprite_split({
  sheet: '~/sprites/boss.png',
  frames: [
    {name: 'idle-0', x: 0, y: 0, width: 128, height: 128, duration: 0.2},
    {name: 'idle-1', x: 128, y: 0, width: 128, height: 128, duration: 0.2},
    {name: 'attack-0', x: 256, y: 0, width: 192, height: 128, duration: 0.1}
  ]
})
```

### Del mapa al recorte

`ffmpeg` usa el orden `crop=ancho:alto:x:y`. Cada frame del JSON se traduce directamente:

```bash
ffmpeg -hide_banner -loglevel error -y -i hero.png \
  -vf "crop=128:128:0:0" hero-frames/hero-0-0.png
```

El bucle completo está en la skill principal. Los nombres seguros permiten usarlos como nombre de archivo sin comillas anidadas. Aun así, mantén el directorio de salida separado del original.

### Errores frecuentes

| Mensaje (ES / EN) | Causa | Solución |
| --- | --- | --- |
| `La rejilla ocupa ... y la hoja mide ...` | La rejilla se sale de la imagen. | Reduce celdas, gaps u offsets. |
| `frames[i] ... se sale de la hoja` | Un rect no cabe. | Corrige `x`, `y`, `width` o `height`. |
| `Nombre de frame duplicado` | Dos frames comparten `name`. | Renombra uno. |
| `solo admite letras, números, punto, guion y guion bajo` | El nombre tiene espacios, `/` u otro símbolo. | Usa `walk-0`, `idle.1`, etc. |
| `Usa grid o frames, no ambos` | Se enviaron las dos formas. | Elige una. |
| `Falta grid o frames` | No hay descripción del corte. | Añade `grid` o `frames`. |
| `Formato no soportado` | La imagen no es PNG, JPEG ni WebP. | Convierte con ffmpeg/ImageMagick. |
| `PNG truncado` / `JPEG sin cabecera SOF legible` | Archivo dañado o incompleto. | Reexporta la imagen. |
| `El tamaño leído no coincide` | El archivo cambió durante la lectura. | Repite la llamada. |

### Límites

- Hoja: 24 MiB como máximo; se lee en base64 para comprobar la cabecera.
- JSON de salida: 4 MiB como máximo.
- Frames: 500; rejilla: 128 columnas y 128 filas como máximo.
- Nombre: 80 caracteres; prefijo: 68 como máximo.
- Vista previa devuelta: 20 frames y 64 KiB de texto.
- Rutas: `~/`, `/sdcard/` o `/data/`, sin `..`; salida con extensión `.json`.
- `dry_run` por defecto `true`; `backup` por defecto `true`.

## EN

The `sprite_split` worker accepts two ways to describe a cut: a **uniform grid** (`grid`) or an **explicit frame list** (`frames`). In both cases it measures the real image before validating and returns a JSON document with the same shape.

### Grid (`grid`)

| Field | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `columns` | integer 1–128 | Yes | — | Cell columns. |
| `rows` | integer 1–128 | Yes | — | Cell rows. |
| `cell_width` | integer ≥ 1 | Yes | — | Cell width in pixels. |
| `cell_height` | integer ≥ 1 | Yes | — | Cell height in pixels. |
| `offset_x` | integer ≥ 0 | No | 0 | Left margin before the first column. |
| `offset_y` | integer ≥ 0 | No | 0 | Top margin before the first row. |
| `gap_x` | integer ≥ 0 | No | 0 | Horizontal gap between cells. |
| `gap_y` | integer ≥ 0 | No | 0 | Vertical gap between cells. |
| `duration` | number ≥ 0 | No | 0 | Duration of each frame in seconds. |
| `prefix` | safe text | No | `frame` | Name prefix. |

The geometry of cell `(row, column)` is:

```text
x = offset_x + column * (cell_width + gap_x)
y = offset_y + row * (cell_height + gap_y)
width  = cell_width
height = cell_height
```

The space occupied by the grid is:

```text
used_width  = offset_x + columns * cell_width  + (columns - 1) * gap_x
used_height = offset_y + rows    * cell_height + (rows - 1)    * gap_y
```

If `used_width > image.width` or `used_height > image.height`, the call fails: a clear error beats silently cropping incomplete frames. If the grid fits but does not cover the whole sheet, a `warnings` entry is added.

Example of a 4×2 grid with 128×128 cells and no margins:

```json
{
  "columns": 4,
  "rows": 2,
  "cell_width": 128,
  "cell_height": 128,
  "duration": 0.1,
  "prefix": "hero"
}
```

Generated names: `hero-0-0`, `hero-0-1`, …, `hero-1-3`.

### Frame list (`frames`)

Each frame describes an arbitrary rectangle. Useful for irregular atlases or for renaming animations.

| Field | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `name` | safe text | No | `frame-<index>` | Unique frame name. |
| `x` | integer ≥ 0 | Yes | — | X coordinate inside the sheet. |
| `y` | integer ≥ 0 | Yes | — | Y coordinate inside the sheet. |
| `width` | integer ≥ 1 | Yes | — | Rectangle width. |
| `height` | integer ≥ 1 | Yes | — | Rectangle height. |
| `duration` | number ≥ 0 | No | 0 | Duration in seconds. |

Validated conditions:

- `x + width <= image.width` and `y + height <= image.height`.
- Unique names; two frames cannot share `name`.
- `name` matches `^[A-Za-z0-9][A-Za-z0-9._-]*$` and is at most 80 characters.
- Between 1 and 500 frames.

Example:

```json
[
  {"name": "idle-0", "x": 0,   "y": 0, "width": 64, "height": 64, "duration": 0.20},
  {"name": "idle-1", "x": 64,  "y": 0, "width": 64, "height": 64, "duration": 0.20},
  {"name": "run-0",  "x": 128, "y": 0, "width": 96, "height": 64, "duration": 0.08},
  {"name": "jump-0", "x": 0,   "y": 64, "width": 96, "height": 64, "duration": 0.12}
]
```

### Generated JSON document

```json
{
  "tool": "sprite-sheet-cutter",
  "schema_version": 1,
  "sheet": "~/sprites/hero.png",
  "image": {"width": 512, "height": 256, "format": "png", "bytes": 18342},
  "grid": {
    "columns": 4, "rows": 2,
    "cell_width": 128, "cell_height": 128,
    "offset_x": 0, "offset_y": 0,
    "gap_x": 0, "gap_y": 0,
    "duration": 0.1, "prefix": "hero"
  },
  "frameCount": 8,
  "totalDuration": 0.8,
  "frames": [
    {"name": "hero-0-0", "rect": {"x": 0, "y": 0, "width": 128, "height": 128}, "duration": 0.1}
  ]
}
```

When the input is a `frames` list, `grid` is `null`. `image.bytes` is the real file size. `totalDuration` sums durations and rounds to milliseconds.

The tool response also includes:

```text
frames             first 20 frames (preview)
previewTruncated   true when there are more than 20
content            full serialized JSON (truncated to 64 KiB)
contentTruncated   true when the textual preview was cut
warnings           non-fatal notices (grid not covering, zero durations)
output / dry_run / written / backup
```

### Three typical cuts

**Horizontal strip.** A character in one row of 6 frames, 64×64:

```text
sprite_split({
  sheet: '~/sprites/player.png',
  grid: {columns: 6, rows: 1, cell_width: 64, cell_height: 64, duration: 0.08, prefix: 'walk'}
})
```

**Spaced grid.** 5 columns, 3 rows, 48×48 cells, 2 px between cells and a 4 px margin:

```text
sprite_split({
  sheet: '~/sprites/tiles.png',
  grid: {columns: 5, rows: 3, cell_width: 48, cell_height: 48,
         offset_x: 4, offset_y: 4, gap_x: 2, gap_y: 2, prefix: 'tile'}
})
```

**Irregular atlas.** Each animation has its own rectangle and duration:

```text
sprite_split({
  sheet: '~/sprites/boss.png',
  frames: [
    {name: 'idle-0', x: 0, y: 0, width: 128, height: 128, duration: 0.2},
    {name: 'idle-1', x: 128, y: 0, width: 128, height: 128, duration: 0.2},
    {name: 'attack-0', x: 256, y: 0, width: 192, height: 128, duration: 0.1}
  ]
})
```

### From map to crop

`ffmpeg` uses the order `crop=width:height:x:y`. Each frame in the JSON maps directly:

```bash
ffmpeg -hide_banner -loglevel error -y -i hero.png \
  -vf "crop=128:128:0:0" hero-frames/hero-0-0.png
```

The full loop is in the main skill. Safe names let them be used as file names without nested quoting. Still, keep the output directory separate from the original.

### Common errors

| Message (ES / EN) | Cause | Fix |
| --- | --- | --- |
| `La rejilla ocupa ... y la hoja mide ...` | Grid overflows the image. | Reduce cells, gaps or offsets. |
| `frames[i] ... se sale de la hoja` | A rect does not fit. | Fix `x`, `y`, `width` or `height`. |
| `Nombre de frame duplicado` | Two frames share `name`. | Rename one. |
| `solo admite letras, números, punto, guion y guion bajo` | Name has spaces, `/` or another symbol. | Use `walk-0`, `idle.1`, etc. |
| `Usa grid o frames, no ambos` | Both forms were sent. | Pick one. |
| `Falta grid o frames` | No cut description. | Add `grid` or `frames`. |
| `Formato no soportado` | Image is not PNG, JPEG or WebP. | Convert with ffmpeg/ImageMagick. |
| `PNG truncado` / `JPEG sin cabecera SOF legible` | Damaged or incomplete file. | Re-export the image. |
| `El tamaño leído no coincide` | File changed during read. | Retry the call. |

### Limits

- Sheet: 24 MiB maximum; read as base64 to inspect the header.
- Output JSON: 4 MiB maximum.
- Frames: 500; grid: 128 columns and 128 rows maximum.
- Name: 80 characters; prefix: 68 maximum.
- Returned preview: 20 frames and 64 KiB of text.
- Paths: `~/`, `/sdcard/` or `/data/`, no `..`; output with `.json` extension.
- `dry_run` defaults to `true`; `backup` defaults to `true`.
