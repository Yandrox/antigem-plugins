---
name: Extractor de paletas / Color palette extractor
description: ES: Extrae la paleta dominante de una imagen local, agrupa colores parecidos, asigna roles primary/surface/accent con texto legible y calcula contraste WCAG; genera tokens JSON/CSS con vista previa y backup, sin red. EN: Extract the dominant palette of a local image, cluster similar colors, assign primary/surface/accent roles with readable text and compute WCAG contrast; generate JSON/CSS tokens with preview and backup, offline.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `image-toolkit` (Image Toolkit). / This skill is now part of the unified `image-toolkit` plugin (Image Toolkit).

# Extractor de paletas / Color palette extractor

## ES

Elegir colores a ojo para un tema o una mini app acaba en paletas con poco contraste. Esta skill mide una imagen local, agrupa sus colores dominantes y propone **roles con contraste comprobado** en lugar de una lista suelta de hexadecimales. El worker no usa red, no sube la imagen y no modifica el original.

**Cómo funciona:** el worker decodifica la imagen, cuenta los píxeles opacos en cubos de 4 bits por canal, fusiona cubos cercanos y devuelve los grupos más frecuentes. Después asigna `dominant`, `surface`, `primary` y `accent`, elige texto negro o blanco para cada fondo y calcula los ratios WCAG. PNG de 8 bits se decodifica en JavaScript puro; JPEG y WebP usan `createImageBitmap`/`OffscreenCanvas` cuando el entorno los ofrece. Si no están disponibles, convierte la imagen a PNG con la receta del terminal.

### Cuándo usarla

- Crear los tokens de color de una mini app o de un tema a partir de una captura o un logo.
- Comprobar si una paleta existente tiene suficiente contraste antes de publicar.
- Extraer colores de una ilustración plana, un póster o una captura de interfaz.
- Unificar el color de varias pantallas con una fuente visual común.
- Generar variables CSS listas para pegar, sin copiar colores a mano.
- Auditar un color concreto con `palette_check` antes de usarlo como texto.

### Tools

| Tool | Qué hace | Escribe |
| --- | --- | --- |
| `palette_extract` | Decodifica la imagen, agrupa colores, asigna roles, calcula contraste y devuelve tokens, CSS y avisos. | Solo con `dry_run:false` y `output`/`css_output` |
| `palette_check` | Calcula el contraste WCAG entre dos colores hex. | No |

### Flujo de trabajo

1. **Pide la imagen y el número de colores.** Si no hay destino, trabaja en memoria. No inventes la ruta ni el formato.
2. **Previsualiza.** Llama a `palette_extract` con la imagen y, si hace falta, `colors` (2-12, por defecto 6). Revisa `colors`, `tokens`, `contrast` y `warnings`.
3. **Valora los roles.** `dominant` es el color más frecuente; `surface` busca un neutro claro u oscuro; `primary` el color con mejor puntuación de saturación y luminancia; `accent` un tono distinto. Los roles son una propuesta, no una verdad absoluta: si la imagen es casi gris o de un solo color, el worker lo avisa.
4. **Comprueba el contraste.** Mira `contrast` y prueba pares concretos con `palette_check`. Un ratio menor de 4.5:1 en texto normal exige texto grande o ajustar el color.
5. **Escribe solo si el usuario lo pide.** Repite con `output:'...json'`, `css_output:'...css'` y `dry_run:false`. Si el destino existía, se crea `<destino>.bak` antes de sobrescribir.
6. **Verifica.** Abre el JSON, confirma que `tokens` coincide con el CSS y que el hash de la imagen original no cambió.
7. **Informa** de rutas escritas, número de colores, roles, ratios y avisos.

### Ejemplo

```text
palette_extract({
  image: '~/capturas/panel.png',
  colors: 6,
  output: '~/diseno/paleta.json',
  css_output: '~/diseno/paleta.css',
  dry_run: true
})
```

Resultado resumido (los valores dependen de la imagen):

```json
{
  "tool": "color-palette-extractor",
  "schema_version": 1,
  "image": {"path": "~/capturas/panel.png", "width": 1080, "height": 2400,
            "format": "png", "bytes": 184320, "opaque_pixels": 2419200},
  "requested_colors": 6,
  "colors": [
    {"hex": "#1E293B", "rgb": {"red": 30, "green": 41, "blue": 59},
     "count": 1209000, "percentage": 50, "luminance": 0.025, "saturation": 0.33, "hue": 217},
    {"hex": "#F8FAFC", "rgb": {"red": 248, "green": 250, "blue": 252},
     "count": 604800, "percentage": 25, "luminance": 0.965, "saturation": 0.2, "hue": 210}
  ],
  "tokens": {
    "primary": "#2563EB", "on_primary": "#FFFFFF",
    "surface": "#F8FAFC", "on_surface": "#000000",
    "accent": "#F59E0B", "dominant": "#1E293B"
  },
  "contrast": {
    "primary_on_surface": {"ratio": 5.17, "aa": true, "aaa": false, "aaLarge": true, "aaaLarge": true},
    "on_surface_on_surface": {"ratio": 19.6, "aa": true, "aaa": true, "aaLarge": true, "aaaLarge": true}
  },
  "warnings": [],
  "dry_run": true,
  "written": {"json": false, "css": false}
}
```

Con `dry_run:false` se escribe el documento completo y el CSS; la respuesta devuelve el mismo resumen y las rutas en `outputs`.

### Roles y tokens

| Token | Significado | Cómo se elige |
| --- | --- | --- |
| `dominant` | Color más frecuente de la imagen. | El grupo con más píxeles. |
| `surface` | Fondo principal. | Un neutro claro u oscuro entre los más frecuentes; si no hay, el dominante. |
| `primary` | Color de acción o marca. | El color no usado como `surface` con mejor saturación, luminancia media y presencia. |
| `accent` | Acento secundario. | Otro color con un tono distinto (≥20°) al `primary`; si no existe, el `dominant`. |
| `on_surface` | Texto sobre `surface`. | Negro o blanco, el que dé más contraste. |
| `on_primary` | Texto sobre `primary`. | Negro o blanco, el que dé más contraste. |

Uso típico:

```css
:root {
  --color-primary: #2563EB;
  --color-on-primary: #FFFFFF;
  --color-surface: #F8FAFC;
  --color-on-surface: #000000;
  --color-accent: #F59E0B;
  --color-dominant: #1E293B;
}

.button {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
```

### Si el worker no puede decodificar la imagen

PNG de 8 bits funciona sin dependencias. JPEG y WebP necesitan `createImageBitmap` y `OffscreenCanvas`; si el worker responde que no están disponibles, convierte una copia a PNG en el terminal local:

```bash
proot-distro login ubuntu -- bash -lc 'for c in ffmpeg magick convert; do printf "%-8s " "$c"; command -v "$c" || echo MISSING; done'
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y ffmpeg imagemagick'
```

```bash
ffmpeg -y -i "$HOME/fotos/panel.jpg" -pix_fmt rgb24 "$HOME/fotos/panel.png"
```

Para PNG entrelazado o de 16 bits:

```bash
magick "$HOME/capturas/raro.png" -depth 8 -interlace none "$HOME/capturas/raro-8bit.png"
```

Comprueba el resultado:

```bash
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,pix_fmt -of default=nw=1 "$HOME/fotos/panel.png"
sha256sum "$HOME/fotos/panel.jpg"
```

Y vuelve a llamar a `palette_extract` con el PNG nuevo. No sobrescribas la imagen original.

### Reglas

- La imagen debe existir, ser `.png`, `.jpg`, `.jpeg` o `.webp`, pesar 24 MiB o menos, tener 8 megapíxeles o menos y estar bajo `~/`, `/sdcard/` o `/data/`. No se aceptan rutas con `..`.
- PNG de 8 bits por canal y sin entrelazar (tipos 0 gris, 2 RGB, 3 paleta, 4 gris+alfa y 6 RGBA) se decodifica en JavaScript puro. Los PNG de 16 bits o entrelazados se intentan con canvas; si no está disponible, se rechazan y hay que convertirlos. Los píxeles con alfa menor de 128 se ignoran.
- JPEG/WebP: se decodifican solo si el entorno ofrece `createImageBitmap` y `OffscreenCanvas`. Si no, el error lo indica y la receta de arriba convierte a PNG.
- `colors` va de 2 a 12; si la imagen tiene menos colores, se devuelven todos. La paleta es una aproximación por cubos de 4 bits, no una medición colorimétrica exacta.
- `palette_check` acepta `#RGB` y `#RRGGBB`, calcula luminancia relativa WCAG 2.x y devuelve `ratio`, `aa`, `aaa`, `aaLarge`, `aaaLarge` y `readable`.
- `dry_run` es `true` por defecto: sin `dry_run:false` no se escribe nada. `backup` es `true` por defecto y crea `<destino>.bak` si el archivo ya existe.
- `output` debe terminar en `.json`; `css_output`, en `.css`. Escribe el JSON completo con colores, tokens, contraste, CSS y avisos.
- El worker no modifica la imagen ni genera imágenes nuevas: solo lee píxeles y escribe texto.
- Todo ocurre en el dispositivo: sin subir capturas, sin API keys y sin servicios remotos.

Lee `paletas.md` para el algoritmo de cuantización, la tabla de contraste, la estructura completa del JSON, los errores y ejemplos de fotos, capturas y paletas planas.

## EN

Picking colors by eye for a theme or a mini app ends in palettes with poor contrast. This skill measures a local image, clusters its dominant colors and proposes **roles with verified contrast** instead of a loose list of hex values. The worker uses no network, never uploads the image and never modifies the original.

**How it works:** the worker decodes the image, counts opaque pixels in 4-bit-per-channel bins, merges nearby bins and returns the most frequent groups. It then assigns `dominant`, `surface`, `primary` and `accent`, picks black or white text for each background and computes WCAG ratios. 8-bit PNG is decoded in pure JavaScript; JPEG and WebP use `createImageBitmap`/`OffscreenCanvas` when the environment provides them. If they are missing, convert the image to PNG with the terminal recipe.

### When to use it

- Create color tokens for a mini app or a theme from a screenshot or logo.
- Check whether an existing palette has enough contrast before publishing.
- Extract colors from flat illustration, a poster or an interface screenshot.
- Unify the color of several screens with a shared visual source.
- Generate ready-to-paste CSS variables without copying colors by hand.
- Audit one concrete color with `palette_check` before using it as text.

### Tools

| Tool | What it does | Writes |
| --- | --- | --- |
| `palette_extract` | Decodes the image, clusters colors, assigns roles, computes contrast and returns tokens, CSS and warnings. | Only with `dry_run:false` and `output`/`css_output` |
| `palette_check` | Computes WCAG contrast between two hex colors. | No |

### Workflow

1. **Ask for the image and the number of colors.** If there is no destination, work in memory. Do not invent the path or format.
2. **Preview.** Call `palette_extract` with the image and, if needed, `colors` (2-12, default 6). Review `colors`, `tokens`, `contrast` and `warnings`.
3. **Judge the roles.** `dominant` is the most frequent color; `surface` looks for a light or dark neutral; `primary` is the color with the best saturation/luminance score; `accent` is a different hue. Roles are a proposal, not absolute truth: the worker warns when the image is almost gray or has a single color.
4. **Check contrast.** Read `contrast` and test concrete pairs with `palette_check`. A ratio below 4.5:1 for normal text needs large text or an adjusted color.
5. **Write only when the user asks.** Repeat with `output:'...json'`, `css_output:'...css'` and `dry_run:false`. If the target existed, `<target>.bak` is created before overwriting.
6. **Verify.** Open the JSON, confirm `tokens` matches the CSS and that the original image hash did not change.
7. **Report** written paths, color count, roles, ratios and warnings.

### Example

```text
palette_extract({
  image: '~/screenshots/panel.png',
  colors: 6,
  output: '~/design/palette.json',
  css_output: '~/design/palette.css',
  dry_run: true
})
```

Abridged result (values depend on the image):

```json
{
  "tool": "color-palette-extractor",
  "schema_version": 1,
  "image": {"path": "~/screenshots/panel.png", "width": 1080, "height": 2400,
            "format": "png", "bytes": 184320, "opaque_pixels": 2419200},
  "requested_colors": 6,
  "colors": [
    {"hex": "#1E293B", "rgb": {"red": 30, "green": 41, "blue": 59},
     "count": 1209000, "percentage": 50, "luminance": 0.025, "saturation": 0.33, "hue": 217},
    {"hex": "#F8FAFC", "rgb": {"red": 248, "green": 250, "blue": 252},
     "count": 604800, "percentage": 25, "luminance": 0.965, "saturation": 0.2, "hue": 210}
  ],
  "tokens": {
    "primary": "#2563EB", "on_primary": "#FFFFFF",
    "surface": "#F8FAFC", "on_surface": "#000000",
    "accent": "#F59E0B", "dominant": "#1E293B"
  },
  "contrast": {
    "primary_on_surface": {"ratio": 5.17, "aa": true, "aaa": false, "aaLarge": true, "aaaLarge": true},
    "on_surface_on_surface": {"ratio": 19.6, "aa": true, "aaa": true, "aaLarge": true, "aaaLarge": true}
  },
  "warnings": [],
  "dry_run": true,
  "written": {"json": false, "css": false}
}
```

With `dry_run:false` the full document and the CSS are written; the response returns the same summary and the paths in `outputs`.

### Roles and tokens

| Token | Meaning | How it is chosen |
| --- | --- | --- |
| `dominant` | Most frequent color in the image. | The group with the most pixels. |
| `surface` | Main background. | A light or dark neutral among the most frequent; if none, the dominant. |
| `primary` | Action or brand color. | The color not used as `surface` with the best saturation, mid luminance and presence. |
| `accent` | Secondary accent. | Another color with a hue at least 20° away from `primary`; if none, the `dominant`. |
| `on_surface` | Text over `surface`. | Black or white, whichever has more contrast. |
| `on_primary` | Text over `primary`. | Black or white, whichever has more contrast. |

Typical use:

```css
:root {
  --color-primary: #2563EB;
  --color-on-primary: #FFFFFF;
  --color-surface: #F8FAFC;
  --color-on-surface: #000000;
  --color-accent: #F59E0B;
  --color-dominant: #1E293B;
}

.button {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
```

### If the worker cannot decode the image

8-bit PNG works without dependencies. JPEG and WebP need `createImageBitmap` and `OffscreenCanvas`; if the worker says they are unavailable, convert a copy to PNG in the local terminal:

```bash
proot-distro login ubuntu -- bash -lc 'for c in ffmpeg magick convert; do printf "%-8s " "$c"; command -v "$c" || echo MISSING; done'
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y ffmpeg imagemagick'
```

```bash
ffmpeg -y -i "$HOME/photos/panel.jpg" -pix_fmt rgb24 "$HOME/photos/panel.png"
```

For interlaced or 16-bit PNG:

```bash
magick "$HOME/screenshots/rare.png" -depth 8 -interlace none "$HOME/screenshots/rare-8bit.png"
```

Check the result:

```bash
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,pix_fmt -of default=nw=1 "$HOME/photos/panel.png"
sha256sum "$HOME/photos/panel.jpg"
```

Then call `palette_extract` again with the new PNG. Do not overwrite the original image.

### Rules

- The image must exist, be `.png`, `.jpg`, `.jpeg` or `.webp`, be 24 MiB or smaller, be 8 megapixels or smaller and live under `~/`, `/sdcard/` or `/data/`. Paths containing `..` are rejected.
- 8-bit, non-interlaced PNG (types 0 gray, 2 RGB, 3 palette, 4 gray+alpha and 6 RGBA) is decoded in pure JavaScript. 16-bit or interlaced PNG is attempted through canvas; if canvas is unavailable it is rejected and must be converted. Pixels with alpha below 128 are ignored.
- JPEG/WebP: decoded only when the environment provides `createImageBitmap` and `OffscreenCanvas`. Otherwise the error says so and the recipe above converts to PNG.
- `colors` ranges from 2 to 12; if the image has fewer colors, all are returned. The palette is an approximation using 4-bit bins, not an exact colorimetric measurement.
- `palette_check` accepts `#RGB` and `#RRGGBB`, computes WCAG 2.x relative luminance and returns `ratio`, `aa`, `aaa`, `aaLarge`, `aaaLarge` and `readable`.
- `dry_run` defaults to `true`: nothing is written without `dry_run:false`. `backup` defaults to `true` and creates `<target>.bak` when the file already exists.
- `output` must end in `.json`; `css_output` must end in `.css`. The full JSON contains colors, tokens, contrast, CSS and warnings.
- The worker does not modify the image or generate new images: it only reads pixels and writes text.
- Everything happens on the device: no screenshot upload, no API keys and no remote services.

Read `paletas.md` for the quantization algorithm, contrast table, full JSON structure, errors and examples for photos, screenshots and flat palettes.
