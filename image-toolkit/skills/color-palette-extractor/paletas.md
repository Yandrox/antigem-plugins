# Paletas, roles y contraste / Palettes, roles and contrast

## ES

El worker `palette_extract` no elige colores "bonitos": mide la imagen real, agrupa tonos parecidos y propone roles con ratios WCAG. Esta página documenta el algoritmo, la estructura del JSON y los errores para que puedas interpretar o repetir el resultado.

### Cuantización

1. **Lectura.** PNG se decodifica en JavaScript puro (8 bits, sin entrelazar). JPEG/WebP se dibujan en un `OffscreenCanvas` si el entorno lo permite.
2. **Filtro alfa.** Se ignoran los píxeles con alfa menor de 128; un fondo totalmente transparente no aporta color.
3. **Cubos de 4 bits.** Cada canal se reduce a 16 niveles: `canal >> 4`. Hay 16 × 16 × 16 = 4096 cubos posibles.
4. **Fusión.** Los cubos se ordenan por número de píxeles. Cada cubo se une al grupo más cercano si la distancia RGB es ≤ 38 o si ya hay 64 grupos; si no, crea uno nuevo. Así se evita devolver cientos de variaciones de un mismo tono.
5. **Selección.** Se devuelven los `colors` grupos más frecuentes (2-12). Cada uno incluye el promedio RGB, el HEX, el conteo, el porcentaje, la luminancia relativa, la saturación y el tono.

La distancia es euclídea en RGB:

```text
d = sqrt((r1-r2)^2 + (g1-g2)^2 + (b1-b2)^2)
```

Es una aproximación perceptual suficiente para tokens de interfaz, no un espacio CIELAB. Dos colores visualmente parecidos pueden caer en grupos distintos si la imagen tiene mucho ruido.

### Roles

| Rol | Regla |
| --- | --- |
| `dominant` | El grupo con más píxeles (`colors[0]`). |
| `surface` | Entre los 10 primeros, un color con saturación < 0.22 y luminancia ≥ 0.7 o ≤ 0.22, el más frecuente. Si no hay, se usa `dominant`. |
| `primary` | El color distinto de `surface` con mayor puntuación: `saturación*0.55 + (1-|luminancia-0.5|)*0.3 + min(porcentaje,40)/40*0.15`, con penalización de 0.2 si la luminancia supera 0.9. |
| `accent` | Otro color con distancia de tono ≥ 20° respecto a `primary`; si no existe, el primer color distinto; si tampoco, `dominant`. |
| `on_surface` | `#000000` o `#FFFFFF`, el que tenga más contraste sobre `surface`. |
| `on_primary` | `#000000` o `#FFFFFF`, el que tenga más contraste sobre `primary`. |

Avisos habituales:

- **Un solo color:** la imagen es plana o casi; todos los roles comparten el mismo tono.
- **Casi gris:** la saturación máxima es < 0.12; `primary` y `accent` tendrán poco color.
- **Contraste WCAG:** cualquier par de `contrast` que no llegue a AA genera un aviso. Puede seguir siendo válido para texto grande (≥ 24 px normal o ≥ 18.66 px negrita), pero revísalo.

### Contraste WCAG 2.x

Luminancia relativa de un canal sRGB:

```text
c = canal / 255
c <= 0.03928  ->  c / 12.92
c >  0.03928  ->  ((c + 0.055) / 1.055) ^ 2.4

L = 0.2126*R + 0.7152*G + 0.0722*B
```

Ratio entre dos colores:

```text
ratio = (L_claro + 0.05) / (L_oscuro + 0.05)
```

| Criterio | Ratio mínimo |
| --- | --- |
| AA texto normal | 4.5:1 |
| AA texto grande | 3:1 |
| AAA texto normal | 7:1 |
| AAA texto grande | 4.5:1 |

`palette_check` devuelve `ratio`, `aa`, `aaa`, `aaLarge`, `aaaLarge` y `readable` (`aa || aaLarge`). `readable:true` no significa que todo el texto pase AAA; úsalo como primer filtro.

Pares que calcula `palette_extract`:

| Par | Para qué |
| --- | --- |
| `primary_on_surface` | Botones o enlaces sobre el fondo. |
| `accent_on_surface` | Acentos y etiquetas sobre el fondo. |
| `on_surface_on_surface` | Texto principal sobre `surface`. |
| `on_primary_on_primary` | Texto dentro de un botón `primary`. |
| `dominant_on_surface` | Contraste del color dominante contra el fondo. |

### Documento JSON

```json
{
  "tool": "color-palette-extractor",
  "schema_version": 1,
  "image": {
    "path": "~/capturas/panel.png",
    "width": 1080,
    "height": 2400,
    "format": "png",
    "bytes": 184320,
    "opaque_pixels": 2419200
  },
  "requested_colors": 6,
  "colors": [
    {
      "hex": "#1E293B",
      "rgb": {"red": 30, "green": 41, "blue": 59},
      "count": 1209000,
      "percentage": 50,
      "luminance": 0.025,
      "saturation": 0.33,
      "hue": 217
    }
  ],
  "tokens": {
    "primary": "#2563EB",
    "on_primary": "#FFFFFF",
    "surface": "#F8FAFC",
    "on_surface": "#000000",
    "accent": "#F59E0B",
    "dominant": "#1E293B"
  },
  "contrast": {
    "primary_on_surface": {"ratio": 5.17, "aa": true, "aaa": false, "aaLarge": true, "aaaLarge": true},
    "accent_on_surface": {"ratio": 2.13, "aa": false, "aaa": false, "aaLarge": false, "aaaLarge": false},
    "on_surface_on_surface": {"ratio": 19.6, "aa": true, "aaa": true, "aaLarge": true, "aaaLarge": true},
    "on_primary_on_primary": {"ratio": 5.17, "aa": true, "aaa": false, "aaLarge": true, "aaaLarge": true},
    "dominant_on_surface": {"ratio": 12.4, "aa": true, "aaa": true, "aaLarge": true, "aaaLarge": true}
  },
  "css": ":root {\n  --color-primary: #2563EB;\n  ...\n}\n",
  "warnings": [
    "accent_on_surface no alcanza WCAG AA (2.13:1); usa texto grande o ajusta los colores / accent_on_surface does not reach WCAG AA (2.13:1); use large text or adjust the colors"
  ]
}
```

El aviso aparece porque `accent_on_surface` queda en 2.13:1: sirve para un borde o un icono grande, no para texto normal. Cambia el acento o usa `on_surface` para el texto.

Notas:

- `image.bytes` es el tamaño real del archivo; `opaque_pixels` es el número de píxeles contados (en JPEG/WebP de más de 2 millones puede ser una muestra).
- `percentage` se calcula sobre los píxeles contados y puede no sumar 100 por el redondeo a un decimal.
- `hue` va de 0 a 359; `saturation` y `luminance`, de 0 a 1.
- `css` es el mismo bloque que se escribe con `css_output`.
- `requested_colors` es el valor pedido (2-12), aunque `colors` tenga menos entradas.

La respuesta de la tool añade:

```text
ok                 true
tool               "palette_extract"
content            JSON serializado (máximo 64 KiB)
contentTruncated   true si la vista textual se recortó
outputs            {json, css} rutas pedidas o null
dry_run            true/false
written            {json, css}
backups            {json, css} rutas .bak o null
message            resumen bilingüe de lo escrito
```

### Tres paletas típicas

**Captura de interfaz.** Fondo claro, texto oscuro y un color de marca:

```text
palette_extract({image: '~/capturas/panel.png', colors: 6})
```

Espera `surface` claro, `on_surface` negro, `primary` saturado y `accent` distinto. Si el fondo no es neutro, `surface` puede ser el dominante; revisa `on_surface`.

**Ilustración plana o logo.** Pocos colores y muy saturados:

```text
palette_extract({image: '~/marca/logo.png', colors: 4})
```

Puede que `surface` y `dominant` coincidan y que `accent` repita `primary`; el aviso de un solo color o de paleta pequeña lo explica.

**Foto.** Miles de tonos; la cuantización devuelve los más frecuentes (cielo, piel, fondo):

```text
palette_extract({image: '~/fotos/playa.jpg', colors: 8})
```

Si el worker no puede decodificar JPEG, convierte una copia a PNG:

```bash
ffmpeg -y -i "$HOME/fotos/playa.jpg" -pix_fmt rgb24 "$HOME/fotos/playa.png"
```

**Gris o monocromo.** La saturación será baja y los roles tendrán poco color. Es útil para un tema neutro, pero no esperes un `primary` vivo.

### Comprobar un par concreto

```text
palette_check({foreground: '#1E293B', background: '#F8FAFC'})
palette_check({foreground: '#FFFFFF', background: '#2563EB'})
```

Salida:

```json
{
  "ok": true,
  "tool": "palette_check",
  "foreground": "#1E293B",
  "background": "#F8FAFC",
  "ratio": 13.2,
  "aa": true,
  "aaa": true,
  "aaLarge": true,
  "aaaLarge": true,
  "readable": true,
  "message": "Contraste 13.2:1 — AA sí, AAA sí / Contrast 13.2:1 — AA yes, AAA yes"
}
```

### Verificar lo escrito

```bash
python3 - "$HOME/diseno/paleta.json" <<'PY'
import json, sys
doc = json.load(open(sys.argv[1], encoding='utf-8'))
print('colores:', len(doc['colors']))
print('tokens:', doc['tokens'])
print('avisos:', len(doc['warnings']))
PY
```

```bash
grep -E '^  --color-' "$HOME/diseno/paleta.css"
sha256sum "$HOME/capturas/panel.png"
```

El hash de la imagen debe ser el mismo antes y después: el worker solo lee.

### Errores frecuentes

| Mensaje (ES / EN) | Causa | Solución |
| --- | --- | --- |
| `debe empezar por ~/, /sdcard/ o /data/` | Ruta relativa o URL. | Usa una ruta local absoluta permitida. |
| `no puede contener ..` | Intento de salir del directorio. | Usa una ruta directa. |
| `debe terminar en .png, .jpg, .jpeg, .webp` | Extensión no admitida. | Convierte o renombra con la extensión real. |
| `No se pudo leer ...` | No existe o no hay permiso. | Comprueba la ruta y el acceso. |
| `El archivo está vacío` | Archivo de 0 bytes. | Reexporta la imagen. |
| `La imagen supera el límite de 24 MiB` | Archivo demasiado grande. | Redúcela o recórtala antes. |
| `Formato no soportado` | Los bytes no son PNG/JPEG/WebP. | Convierte con ffmpeg/ImageMagick. |
| `PNG sin IHDR` / `PNG truncado` | Archivo dañado o incompleto. | Reexporta la imagen. |
| `PNG de N bits: se admiten 8 bits` | PNG de 16 bits. | `magick in.png -depth 8 out.png`. |
| `PNG entrelazado` | PNG con Adam7. | `magick in.png -interlace none out.png`. |
| `PNG sin datos IDAT` | PNG sin píxeles. | Reexporta la imagen. |
| `La imagen tiene N píxeles; el máximo es 8388608` | Más de 8 MP. | Redimensiona a menos de 8 MP. |
| `No hay píxeles opacos para analizar` | Todo es transparente. | Usa una imagen con contenido opaco. |
| `JPEG/WebP necesita createImageBitmap y OffscreenCanvas` | El worker no tiene canvas. | Convierte a PNG con ffmpeg. |
| `Color hexadecimal inválido` | `palette_check` recibió algo que no es `#RGB`/`#RRGGBB`. | Corrige el hex. |
| `La ruta JSON de salida debe terminar en .json` | `output` con otra extensión. | Usa `.json`. |
| `La ruta CSS de salida debe terminar en .css` | `css_output` con otra extensión. | Usa `.css`. |

### Límites

- Imagen: 24 MiB y 8 megapíxeles; se lee completa para PNG y se muestrea por encima de 2 millones de píxeles en JPEG/WebP.
- PNG: 8 bits por canal y sin entrelazar (tipos 0/2/3/4/6) en JS puro; 16 bits o entrelazado solo si el entorno ofrece canvas. Paleta y `tRNS` incluidos.
- Cubos: 4096; grupos máximos: 64; colores devueltos: 2-12.
- Salida JSON/CSS: 4 MiB; vista textual devuelta: 64 KiB.
- Alfa: se ignoran píxeles con alfa < 128.
- `dry_run` por defecto `true`; `backup` por defecto `true`.
- Sin red, sin API keys y sin servicios remotos; el original nunca se modifica.

## EN

The `palette_extract` worker does not pick "pretty" colors: it measures the real image, clusters similar tones and proposes roles with WCAG ratios. This page documents the algorithm, the JSON structure and the errors so you can interpret or reproduce the result.

### Quantization

1. **Read.** PNG is decoded in pure JavaScript (8-bit, non-interlaced). JPEG/WebP are drawn into an `OffscreenCanvas` when the environment allows it.
2. **Alpha filter.** Pixels with alpha below 128 are ignored; a fully transparent background contributes no color.
3. **4-bit bins.** Each channel is reduced to 16 levels: `channel >> 4`. There are 16 × 16 × 16 = 4096 possible bins.
4. **Merge.** Bins are sorted by pixel count. Each bin joins the nearest group when the RGB distance is ≤ 38 or when 64 groups already exist; otherwise it starts a new one. This avoids returning hundreds of variations of the same tone.
5. **Select.** The `colors` most frequent groups (2-12) are returned. Each includes the average RGB, HEX, count, percentage, relative luminance, saturation and hue.

Distance is Euclidean in RGB:

```text
d = sqrt((r1-r2)^2 + (g1-g2)^2 + (b1-b2)^2)
```

It is a perceptual approximation good enough for interface tokens, not a CIELAB space. Visually similar colors can land in different groups when the image is noisy.

### Roles

| Role | Rule |
| --- | --- |
| `dominant` | The group with the most pixels (`colors[0]`). |
| `surface` | Among the first 10, a color with saturation < 0.22 and luminance ≥ 0.7 or ≤ 0.22, the most frequent. If none, `dominant` is used. |
| `primary` | The color other than `surface` with the highest score: `saturation*0.55 + (1-|luminance-0.5|)*0.3 + min(percentage,40)/40*0.15`, with a 0.2 penalty when luminance exceeds 0.9. |
| `accent` | Another color with a hue distance ≥ 20° from `primary`; if none, the first different color; if none, `dominant`. |
| `on_surface` | `#000000` or `#FFFFFF`, whichever has more contrast on `surface`. |
| `on_primary` | `#000000` or `#FFFFFF`, whichever has more contrast on `primary`. |

Common warnings:

- **Single color:** the image is flat or nearly so; all roles share the same tone.
- **Almost gray:** maximum saturation is < 0.12; `primary` and `accent` will have little color.
- **WCAG contrast:** any `contrast` pair below AA produces a warning. It may still be valid for large text (≥ 24 px normal or ≥ 18.66 px bold), but review it.

### WCAG 2.x contrast

Relative luminance of one sRGB channel:

```text
c = channel / 255
c <= 0.03928  ->  c / 12.92
c >  0.03928  ->  ((c + 0.055) / 1.055) ^ 2.4

L = 0.2126*R + 0.7152*G + 0.0722*B
```

Ratio between two colors:

```text
ratio = (L_lighter + 0.05) / (L_darker + 0.05)
```

| Criterion | Minimum ratio |
| --- | --- |
| AA normal text | 4.5:1 |
| AA large text | 3:1 |
| AAA normal text | 7:1 |
| AAA large text | 4.5:1 |

`palette_check` returns `ratio`, `aa`, `aaa`, `aaLarge`, `aaaLarge` and `readable` (`aa || aaLarge`). `readable:true` does not mean all text passes AAA; use it as a first filter.

Pairs computed by `palette_extract`:

| Pair | Purpose |
| --- | --- |
| `primary_on_surface` | Buttons or links over the background. |
| `accent_on_surface` | Accents and labels over the background. |
| `on_surface_on_surface` | Main text over `surface`. |
| `on_primary_on_primary` | Text inside a `primary` button. |
| `dominant_on_surface` | Contrast of the dominant color against the background. |

### JSON document

```json
{
  "tool": "color-palette-extractor",
  "schema_version": 1,
  "image": {
    "path": "~/screenshots/panel.png",
    "width": 1080,
    "height": 2400,
    "format": "png",
    "bytes": 184320,
    "opaque_pixels": 2419200
  },
  "requested_colors": 6,
  "colors": [
    {
      "hex": "#1E293B",
      "rgb": {"red": 30, "green": 41, "blue": 59},
      "count": 1209000,
      "percentage": 50,
      "luminance": 0.025,
      "saturation": 0.33,
      "hue": 217
    }
  ],
  "tokens": {
    "primary": "#2563EB",
    "on_primary": "#FFFFFF",
    "surface": "#F8FAFC",
    "on_surface": "#000000",
    "accent": "#F59E0B",
    "dominant": "#1E293B"
  },
  "contrast": {
    "primary_on_surface": {"ratio": 5.17, "aa": true, "aaa": false, "aaLarge": true, "aaaLarge": true},
    "accent_on_surface": {"ratio": 2.13, "aa": false, "aaa": false, "aaLarge": false, "aaaLarge": false},
    "on_surface_on_surface": {"ratio": 19.6, "aa": true, "aaa": true, "aaLarge": true, "aaaLarge": true},
    "on_primary_on_primary": {"ratio": 5.17, "aa": true, "aaa": false, "aaLarge": true, "aaaLarge": true},
    "dominant_on_surface": {"ratio": 12.4, "aa": true, "aaa": true, "aaLarge": true, "aaaLarge": true}
  },
  "css": ":root {\n  --color-primary: #2563EB;\n  ...\n}\n",
  "warnings": [
    "accent_on_surface no alcanza WCAG AA (2.13:1); usa texto grande o ajusta los colores / accent_on_surface does not reach WCAG AA (2.13:1); use large text or adjust the colors"
  ]
}
```

The warning appears because `accent_on_surface` is 2.13:1: fine for a border or a large icon, not for normal text. Change the accent or use `on_surface` for the text.

Notes:

- `image.bytes` is the real file size; `opaque_pixels` is the counted pixel count (for JPEG/WebP above 2 million it may be a sample).
- `percentage` is computed over the counted pixels and may not sum to 100 because of one-decimal rounding.
- `hue` ranges from 0 to 359; `saturation` and `luminance` range from 0 to 1.
- `css` is the same block written with `css_output`.
- `requested_colors` is the requested value (2-12), even when `colors` has fewer entries.

The tool response adds:

```text
ok                 true
tool               "palette_extract"
content            serialized JSON (maximum 64 KiB)
contentTruncated   true when the textual preview was cut
outputs            {json, css} requested paths or null
dry_run            true/false
written            {json, css}
backups            {json, css} .bak paths or null
message            bilingual summary of what was written
```

### Three typical palettes

**Interface screenshot.** Light background, dark text and a brand color:

```text
palette_extract({image: '~/screenshots/panel.png', colors: 6})
```

Expect a light `surface`, black `on_surface`, a saturated `primary` and a distinct `accent`. If the background is not neutral, `surface` may be the dominant; review `on_surface`.

**Flat illustration or logo.** Few, highly saturated colors:

```text
palette_extract({image: '~/brand/logo.png', colors: 4})
```

`surface` and `dominant` may coincide and `accent` may repeat `primary`; the single-color or small-palette warning explains it.

**Photo.** Thousands of tones; quantization returns the most frequent ones (sky, skin, background):

```text
palette_extract({image: '~/photos/beach.jpg', colors: 8})
```

If the worker cannot decode JPEG, convert a copy to PNG:

```bash
ffmpeg -y -i "$HOME/photos/beach.jpg" -pix_fmt rgb24 "$HOME/photos/beach.png"
```

**Gray or monochrome.** Saturation will be low and roles will have little color. Useful for a neutral theme, but do not expect a vivid `primary`.

### Check one concrete pair

```text
palette_check({foreground: '#1E293B', background: '#F8FAFC'})
palette_check({foreground: '#FFFFFF', background: '#2563EB'})
```

Output:

```json
{
  "ok": true,
  "tool": "palette_check",
  "foreground": "#1E293B",
  "background": "#F8FAFC",
  "ratio": 13.2,
  "aa": true,
  "aaa": true,
  "aaLarge": true,
  "aaaLarge": true,
  "readable": true,
  "message": "Contraste 13.2:1 — AA sí, AAA sí / Contrast 13.2:1 — AA yes, AAA yes"
}
```

### Verify what was written

```bash
python3 - "$HOME/design/palette.json" <<'PY'
import json, sys
doc = json.load(open(sys.argv[1], encoding='utf-8'))
print('colors:', len(doc['colors']))
print('tokens:', doc['tokens'])
print('warnings:', len(doc['warnings']))
PY
```

```bash
grep -E '^  --color-' "$HOME/design/palette.css"
sha256sum "$HOME/screenshots/panel.png"
```

The image hash must be the same before and after: the worker only reads.

### Common errors

| Message (ES / EN) | Cause | Fix |
| --- | --- | --- |
| `must start with ~/, /sdcard/ or /data/` | Relative path or URL. | Use an allowed absolute local path. |
| `cannot contain ..` | Attempt to leave the directory. | Use a direct path. |
| `must end in .png, .jpg, .jpeg, .webp` | Unsupported extension. | Convert or rename with the real extension. |
| `Could not read ...` | Missing file or permission. | Check the path and access. |
| `File is empty` | 0-byte file. | Re-export the image. |
| `Image exceeds the 24 MiB limit` | File too large. | Resize or crop it first. |
| `Unsupported format` | Bytes are not PNG/JPEG/WebP. | Convert with ffmpeg/ImageMagick. |
| `PNG without IHDR` / `Truncated PNG` | Damaged or incomplete file. | Re-export the image. |
| `PNG at N bits: 8 bits supported` | 16-bit PNG. | `magick in.png -depth 8 out.png`. |
| `Interlaced PNG` | Adam7 PNG. | `magick in.png -interlace none out.png`. |
| `PNG without IDAT data` | PNG without pixels. | Re-export the image. |
| `Image has N pixels; the maximum is 8388608` | More than 8 MP. | Resize below 8 MP. |
| `There are no opaque pixels to analyze` | Everything is transparent. | Use an image with opaque content. |
| `JPEG/WebP needs createImageBitmap and OffscreenCanvas` | The worker has no canvas. | Convert to PNG with ffmpeg. |
| `Invalid hex color` | `palette_check` received something other than `#RGB`/`#RRGGBB`. | Fix the hex. |
| `JSON output path must end in .json` | `output` with another extension. | Use `.json`. |
| `CSS output path must end in .css` | `css_output` with another extension. | Use `.css`. |

### Limits

- Image: 24 MiB and 8 megapixels; PNG is read fully, JPEG/WebP are sampled above 2 million pixels.
- PNG: 8 bits per channel, non-interlaced (types 0/2/3/4/6) in pure JS; 16-bit or interlaced only when the environment provides canvas. Palette and `tRNS` included.
- Bins: 4096; maximum groups: 64; returned colors: 2-12.
- JSON/CSS output: 4 MiB; returned textual preview: 64 KiB.
- Alpha: pixels with alpha < 128 are ignored.
- `dry_run` defaults to `true`; `backup` defaults to `true`.
- No network, no API keys and no remote services; the original is never modified.
