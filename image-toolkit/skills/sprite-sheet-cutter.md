---
name: Cortador de sprite sheets / Sprite sheet cutter
description: ES: Divide un sprite sheet PNG/JPEG/WebP local con una rejilla o un mapa de celdas: valida el tamaño real, genera un JSON con nombre, rect y duración y extrae cada frame con ffmpeg. Previsualiza el recuento antes de escribir y nunca toca el original. EN: Split a local PNG/JPEG/WebP sprite sheet with a grid or cell map: validates the real size, generates JSON with name, rect and duration and extracts each frame with ffmpeg. Previews the count before writing and never touches the original.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `image-toolkit` (Image Toolkit). / This skill is now part of the unified `image-toolkit` plugin (Image Toolkit).

# Cortador de sprite sheets / Sprite sheet cutter

## ES

Partir un atlas en frames a mano es lento y fácil de desalinear: un píxel de margen estropea toda la animación y las coordenadas se copian mal. Esta skill separa el trabajo en dos pasos deterministas: **`sprite_split` calcula y valida el mapa de frames** contra el tamaño real de la imagen, y **ffmpeg recorta** cada rectángulo del mapa. El original nunca se modifica.

El worker lee la cabecera de la imagen (PNG, JPEG o WebP), comprueba que la rejilla o los frames caben dentro, detecta nombres duplicados y escribe un JSON estable. El recorte se ejecuta en el terminal local dentro de proot; no se sube nada a Internet.

### Cuándo usarla

- Convertir un atlas de sprites en archivos individuales para un juego 2D o una mini app.
- Extraer frames de una tira horizontal, una rejilla regular o celdas con márgenes y separación.
- Generar un mapa JSON con nombre, `rect` y duración para un motor de animación.
- Comprobar antes de recortar si una rejilla se sale de la hoja o no cubre todo el atlas.
- Repetir el mismo corte de forma reproducible sin contar píxeles a ojo.

### Herramientas

| Herramienta | Qué hace | Escribe |
| --- | --- | --- |
| `sprite_split` | Mide la hoja, valida `grid` o `frames` y devuelve el mapa JSON, totales y avisos. | Solo con `output` y `dry_run:false` |
| `ffmpeg` | Recorta cada `rect` del mapa a un PNG individual. | Archivos nuevos en el directorio de salida |
| `ffprobe` / `identify` | Verifica dimensiones y cantidad de frames después del corte. | No |

### Flujo de trabajo

1. **Pide la imagen, la rejilla o la lista de frames y el destino.** No adivines el corte: si faltan datos, propón valores y espera confirmación.
2. **Mide la hoja.** El worker ya lo hace, pero puedes confirmarlo con `ffprobe` o `identify`. Anota ancho, alto, formato y bytes.
3. **Previsualiza el plan.** Llama a `sprite_split` con `grid` o `frames` y revisa `frameCount`, `frames`, `totalDuration` y `warnings`. Por defecto no escribe nada.
4. **Corrige si hay avisos.** Si la rejilla no cubre la hoja o un frame se sale, ajusta `offset_x`, `offset_y`, `gap_x`, `gap_y`, `cell_width` o `cell_height`. El worker rechaza los rects fuera de límites; nunca recorta en silencio.
5. **Escribe el mapa.** Repite con `output:'...json'` y `dry_run:false`. Si el destino existía, se crea `<output>.bak` antes de sobrescribir.
6. **Recorta con ffmpeg.** Usa el bucle de abajo con el JSON escrito. Crea un directorio nuevo; nunca escribas encima de la hoja.
7. **Verifica.** Cuenta los archivos y compara dimensiones con `frameCount` y con cada `rect`. Comprueba que el hash de la hoja original no cambió.
8. **Informa** rutas, número de frames, duración total, avisos y cualquier frame omitido.

### Ejemplo de plan

```text
sprite_split({
  sheet: '~/sprites/hero.png',
  grid: {columns: 4, rows: 2, cell_width: 128, cell_height: 128,
         offset_x: 0, offset_y: 0, gap_x: 0, gap_y: 0,
         duration: 0.1, prefix: 'hero'},
  output: '~/sprites/hero.json',
  dry_run: true
})
```

Resultado (resumido):

```json
{
  "tool": "sprite-sheet-cutter",
  "schema_version": 1,
  "sheet": "~/sprites/hero.png",
  "image": {"width": 512, "height": 256, "format": "png", "bytes": 18342},
  "grid": {"columns": 4, "rows": 2, "cell_width": 128, "cell_height": 128,
           "offset_x": 0, "offset_y": 0, "gap_x": 0, "gap_y": 0,
           "duration": 0.1, "prefix": "hero"},
  "frameCount": 8,
  "totalDuration": 0.8,
  "frames": [
    {"name": "hero-0-0", "rect": {"x": 0, "y": 0, "width": 128, "height": 128}, "duration": 0.1},
    {"name": "hero-0-1", "rect": {"x": 128, "y": 0, "width": 128, "height": 128}, "duration": 0.1}
  ]
}
```

Con `dry_run:false` y `output` se escribe el documento completo; la respuesta devuelve solo los primeros 20 frames y `previewTruncated:true` si hay más.

### Recorte con ffmpeg

Comprueba el entorno una vez:

```bash
proot-distro login ubuntu -- bash -lc 'for c in ffmpeg ffprobe python3; do printf "%-9s " "$c"; command -v "$c" || echo MISSING; done'
```

Si falta algo:

```bash
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y ffmpeg python3'
```

Recorta cada frame del mapa (nombres seguros, sin espacios ni barras):

```bash
SHEET="$HOME/sprites/hero.png"
MAP="$HOME/sprites/hero.json"
OUT="$HOME/sprites/hero-frames"

mkdir -p "$OUT"

python3 - "$MAP" <<'PY' | while IFS=$'\t' read -r name x y w h; do
import json, sys
doc = json.load(open(sys.argv[1], encoding='utf-8'))
for frame in doc['frames']:
    r = frame['rect']
    print(f"{frame['name']}\t{r['x']}\t{r['y']}\t{r['width']}\t{r['height']}")
PY
  ffmpeg -hide_banner -loglevel error -y -i "$SHEET" \
    -vf "crop=${w}:${h}:${x}:${y}" "$OUT/${name}.png" || exit 1
done
```

Verifica el resultado:

```bash
EXPECTED=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["frameCount"])' "$MAP")
ACTUAL=$(find "$OUT" -maxdepth 1 -name '*.png' | wc -l)
printf 'esperados=%s obtenidos=%s\n' "$EXPECTED" "$ACTUAL"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$OUT/hero-0-0.png"
sha256sum "$SHEET"
```

### Reglas

- La hoja debe existir, ser PNG/JPEG/WebP, pesar 24 MiB o menos y estar en `~/`, `/sdcard/` o `/data/`. No se aceptan rutas con `..`.
- Usa `grid` **o** `frames`; si mandas ambos, la llamada falla para evitar ambigüedad.
- En `grid`, el tamaño ocupado es `offset + celdas + gaps`. Si se sale de la imagen, error; si no cubre toda la hoja, `warnings` lo avisa.
- `offset_x`/`offset_y` empiezan en la esquina superior izquierda. `gap_x`/`gap_y` son píxeles entre celdas, no dentro de ellas.
- Los nombres solo admiten letras, números, punto, guion y guion bajo; deben ser únicos. Así el bucle de ffmpeg no necesita comillas frágiles.
- `duration` está en segundos y se redondea a milisegundos. `totalDuration` es la suma; un valor 0 significa «sin duración definida».
- `dry_run` es `true` por defecto: sin ese cambio no se escribe ningún archivo. `output` debe terminar en `.json`.
- El worker no recorta: solo mide y planifica. El recorte real lo hace ffmpeg con los `rect` del mapa.
- No uses `-y` sobre archivos existentes fuera de `OUT`; el bucle solo escribe en el directorio de frames.
- Todo ocurre en el dispositivo: sin subir el atlas, sin API keys y sin servicios remotos.

Lee `rejillas.md` para la notación completa de rejilla y frames, límites, estructura del JSON, errores y ejemplos de tiras horizontales, rejillas con separación y mapas irregulares.

## EN

Cutting an atlas into frames by hand is slow and easy to misalign: one pixel of margin ruins the whole animation and coordinates get copied wrong. This skill splits the work into two deterministic steps: **`sprite_split` computes and validates the frame map** against the real image size, and **ffmpeg crops** each rectangle from the map. The original is never modified.

The worker reads the image header (PNG, JPEG or WebP), checks that the grid or frames fit inside, detects duplicate names and writes a stable JSON document. Cropping runs in the local terminal inside proot; nothing is uploaded.

### When to use it

- Turn a sprite atlas into individual files for a 2D game or a mini app.
- Extract frames from a horizontal strip, a regular grid or cells with margins and spacing.
- Generate a JSON map with name, `rect` and duration for an animation engine.
- Check before cropping whether a grid overflows the sheet or leaves part of the atlas unused.
- Repeat the same cut reproducibly without counting pixels by eye.

### Tools

| Tool | What it does | Writes |
| --- | --- | --- |
| `sprite_split` | Measures the sheet, validates `grid` or `frames` and returns the JSON map, totals and warnings. | Only with `output` and `dry_run:false` |
| `ffmpeg` | Crops each `rect` from the map into an individual PNG. | New files in the output directory |
| `ffprobe` / `identify` | Verifies dimensions and frame count after cropping. | No |

### Workflow

1. **Ask for the image, grid or frame list, and destination.** Do not guess the cut: if data is missing, propose values and wait for confirmation.
2. **Measure the sheet.** The worker does this, but you can confirm with `ffprobe` or `identify`. Record width, height, format and bytes.
3. **Preview the plan.** Call `sprite_split` with `grid` or `frames` and review `frameCount`, `frames`, `totalDuration` and `warnings`. By default it writes nothing.
4. **Fix warnings.** If the grid does not cover the sheet or a frame is out of bounds, adjust `offset_x`, `offset_y`, `gap_x`, `gap_y`, `cell_width` or `cell_height`. The worker rejects out-of-bounds rects; it never crops silently.
5. **Write the map.** Repeat with `output:'...json'` and `dry_run:false`. If the target existed, `<output>.bak` is created before overwriting.
6. **Crop with ffmpeg.** Use the loop below with the written JSON. Create a new directory; never write over the sheet.
7. **Verify.** Count files and compare dimensions with `frameCount` and each `rect`. Confirm the original sheet hash did not change.
8. **Report** paths, frame count, total duration, warnings and any skipped frame.

### Plan example

```text
sprite_split({
  sheet: '~/sprites/hero.png',
  grid: {columns: 4, rows: 2, cell_width: 128, cell_height: 128,
         offset_x: 0, offset_y: 0, gap_x: 0, gap_y: 0,
         duration: 0.1, prefix: 'hero'},
  output: '~/sprites/hero.json',
  dry_run: true
})
```

Result (abridged):

```json
{
  "tool": "sprite-sheet-cutter",
  "schema_version": 1,
  "sheet": "~/sprites/hero.png",
  "image": {"width": 512, "height": 256, "format": "png", "bytes": 18342},
  "grid": {"columns": 4, "rows": 2, "cell_width": 128, "cell_height": 128,
           "offset_x": 0, "offset_y": 0, "gap_x": 0, "gap_y": 0,
           "duration": 0.1, "prefix": "hero"},
  "frameCount": 8,
  "totalDuration": 0.8,
  "frames": [
    {"name": "hero-0-0", "rect": {"x": 0, "y": 0, "width": 128, "height": 128}, "duration": 0.1},
    {"name": "hero-0-1", "rect": {"x": 128, "y": 0, "width": 128, "height": 128}, "duration": 0.1}
  ]
}
```

With `dry_run:false` and `output`, the full document is written; the response returns only the first 20 frames and `previewTruncated:true` when there are more.

### Cropping with ffmpeg

Check the environment once:

```bash
proot-distro login ubuntu -- bash -lc 'for c in ffmpeg ffprobe python3; do printf "%-9s " "$c"; command -v "$c" || echo MISSING; done'
```

If something is missing:

```bash
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y ffmpeg python3'
```

Crop every frame in the map (safe names, no spaces or slashes):

```bash
SHEET="$HOME/sprites/hero.png"
MAP="$HOME/sprites/hero.json"
OUT="$HOME/sprites/hero-frames"

mkdir -p "$OUT"

python3 - "$MAP" <<'PY' | while IFS=$'\t' read -r name x y w h; do
import json, sys
doc = json.load(open(sys.argv[1], encoding='utf-8'))
for frame in doc['frames']:
    r = frame['rect']
    print(f"{frame['name']}\t{r['x']}\t{r['y']}\t{r['width']}\t{r['height']}")
PY
  ffmpeg -hide_banner -loglevel error -y -i "$SHEET" \
    -vf "crop=${w}:${h}:${x}:${y}" "$OUT/${name}.png" || exit 1
done
```

Verify the result:

```bash
EXPECTED=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["frameCount"])' "$MAP")
ACTUAL=$(find "$OUT" -maxdepth 1 -name '*.png' | wc -l)
printf 'expected=%s actual=%s\n' "$EXPECTED" "$ACTUAL"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$OUT/hero-0-0.png"
sha256sum "$SHEET"
```

### Rules

- The sheet must exist, be PNG/JPEG/WebP, be 24 MiB or smaller and live under `~/`, `/sdcard/` or `/data/`. Paths containing `..` are rejected.
- Use `grid` **or** `frames`; sending both fails to avoid ambiguity.
- In `grid`, the occupied size is `offset + cells + gaps`. Overflowing the image is an error; not covering the whole sheet produces a `warnings` entry.
- `offset_x`/`offset_y` start at the top-left corner. `gap_x`/`gap_y` are pixels between cells, not inside them.
- Names only allow letters, numbers, dot, hyphen and underscore, and must be unique. That keeps the ffmpeg loop free of fragile quoting.
- `duration` is in seconds and rounded to milliseconds. `totalDuration` is the sum; 0 means "no duration defined".
- `dry_run` is `true` by default: without changing it no file is written. `output` must end in `.json`.
- The worker does not crop: it only measures and plans. The actual crop is done by ffmpeg using the `rect` values from the map.
- Do not use `-y` on existing files outside `OUT`; the loop only writes inside the frames directory.
- Everything happens on the device: no atlas upload, no API keys and no remote services.

Read `rejillas.md` for the full grid and frame notation, limits, JSON structure, errors and examples for horizontal strips, spaced grids and irregular maps.
