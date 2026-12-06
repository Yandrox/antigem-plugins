---
name: Procesado de imágenes offline / Offline image pipeline
description: ES: Recetas en proot con ImageMagick y ffmpeg para redimensionar, recortar, convertir, comprimir y generar variantes thumbnail/hero/social de imágenes locales, midiendo tamaño y dimensiones antes y después sin sobrescribir el original. Solo skills, sin red. / EN: Proot recipes with ImageMagick and ffmpeg to resize, crop, convert, compress and generate thumbnail/hero/social variants of local images, measuring size and dimensions before and after without overwriting the original. Skills only, no network.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `image-toolkit` (Image Toolkit). / This skill is now part of the unified `image-toolkit` plugin (Image Toolkit).

# Procesado de imágenes offline / Offline image pipeline

## ES

Esta skill **no tiene tools propias**: da recetas para el terminal local dentro de proot (Ubuntu) con `convert`/`identify` de ImageMagick y `ffmpeg`/`ffprobe`. Prepara imágenes para documentación, mini apps y publicaciones **sin subirlas a ningún servicio**.

**Regla de oro:** nunca escribas sobre el original. Mide dimensiones y bytes antes, genera cada variante en un archivo nuevo y mide después. Si la imagen se va a publicar, quita los metadatos con `-strip` y revisa el resultado.

### Cuándo usarla

- Reducir una foto grande para un README o una mini app sin perder proporción.
- Recortar a una región concreta o a un tamaño fijo (avatar, cabecera, tarjeta social).
- Convertir entre JPEG, PNG y WebP, controlando calidad y transparencia.
- Generar de una vez las variantes `thumbnail`, `hero` y `social` con el mismo centramiento.
- Procesar un lote de imágenes dejando los originales intactos.
- Comprobar cuánto pesa cada salida frente al archivo de entrada.

### Comprobar el entorno

Antes de dar cualquier receta, comprueba qué hay instalado:

```bash
proot-distro login ubuntu -- bash -lc 'for c in convert magick identify montage ffmpeg ffprobe; do printf "%-9s " "$c"; command -v "$c" || echo FALTA; done; convert -version 2>/dev/null | head -n 2; ffmpeg -version 2>/dev/null | head -n 1; convert -list format 2>/dev/null | grep -E "JPEG|PNG|WEBP" | head -n 6'
```

Si falta algo, la instalación es **única y manual** dentro de proot (requiere red una vez; el procesado posterior es offline):

```bash
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y imagemagick ffmpeg'
```

Si tu ImageMagick es v7, sustituye `convert` por `magick` y `identify` por `magick identify`. Si `WEBP` no aparece en `convert -list format`, usa JPEG/PNG o la ruta `ffmpeg -c:v libwebp`.

### Elegir herramienta

| Necesidad | Herramienta | Por qué |
| --- | --- | --- |
| Ver dimensiones, formato y peso | `identify -format`, `stat -c%s` | Da datos exactos antes y después. |
| Redimensionar y recortar | `convert -resize`, `-crop` | Control de geometría (`>`, `^`, `+repage`). |
| Rellenar un lienzo fijo | `-gravity center -extent` | Centra la imagen sin deformarla. |
| Cambiar formato y quitar EXIF | `convert ... -strip` | Salida nueva y sin metadatos. |
| Comprimir JPEG/PNG/WebP | `-quality`, `-define png:compression-level` | Reduce peso con parámetros explícitos. |
| Variantes por lotes | `for` + `convert` | Nombres consistentes y originales intactos. |
| Medir vídeo o usar filtros | `ffprobe`, `ffmpeg -vf scale` | Útil si la fuente es un cuadro de vídeo. |

### Flujo de trabajo

1. **Pide la imagen, la operación y el destino.** No adivines el recorte ni el tamaño: si no los dan, propón los valores por defecto y espera confirmación.
2. **Mide el original** con `identify`, `stat -c%s` y `sha256sum`. Guarda dimensiones y bytes.
3. **Ejecuta la receta** de `recetas.md` con rutas entre comillas y salida en un archivo o directorio nuevo.
4. **Verifica la salida**: `identify`, `stat`, `file` y hash del original sin cambios. Si el peso subió, revisa calidad y formato.
5. **Informa** con comando usado, dimensiones y tamaños antes/después, porcentaje de reducción, avisos y rutas. No borres ni reemplaces el original.

### Reglas

- `-resize 1920x1920>` solo reduce; sin `>` puede agrandar una imagen pequeña.
- `-resize 1200x630^` cubre el lienzo y recorta el sobrante; combínalo con `-gravity center -extent 1200x630`.
- Evita `!` en la geometría: deforma la imagen. Usa `^`, `>` o `-extent` según el caso.
- `-auto-orient` va **antes** de redimensionar cuando la foto viene con EXIF de rotación.
- `-strip` elimina EXIF, GPS y comentarios; para un informe detallado usa `image-metadata-scrubber`.
- JPEG no admite transparencia: convierte con `-background white -alpha remove -alpha off`.
- Calidad orientativa: JPEG 82-88, WebP 78-85. PNG es sin pérdidas; comprimirlo no siempre reduce mucho.
- Usa `mogrify` solo sobre copias en un directorio propio; nunca sobre el directorio de originales.
- Todo ocurre en el teléfono: sin CDNs, sin subir imágenes y sin servicios remotos.

Lee `recetas.md` para los comandos exactos: inspección, resize, crop, formatos, compresión, variantes, lote, contact sheet, verificación y problemas comunes.

## EN

This skill **has no tools of its own**: it provides recipes for the local proot (Ubuntu) terminal using ImageMagick's `convert`/`identify` and `ffmpeg`/`ffprobe`. It prepares images for docs, mini apps and posts **without uploading them anywhere**.

**Golden rule:** never write over the original. Measure dimensions and bytes first, write each variant to a new file and measure afterwards. If the image will be published, strip metadata with `-strip` and review the result.

### When to use it

- Shrink a large photo for a README or mini app without breaking its aspect ratio.
- Crop to a specific region or fixed size (avatar, header, social card).
- Convert between JPEG, PNG and WebP with explicit quality and transparency handling.
- Generate `thumbnail`, `hero` and `social` variants in one pass with the same centering.
- Process a batch of images while leaving the originals untouched.
- Check how much each output weighs compared with the input.

### Check the environment

Before giving any recipe, check what is installed:

```bash
proot-distro login ubuntu -- bash -lc 'for c in convert magick identify montage ffmpeg ffprobe; do printf "%-9s " "$c"; command -v "$c" || echo MISSING; done; convert -version 2>/dev/null | head -n 2; ffmpeg -version 2>/dev/null | head -n 1; convert -list format 2>/dev/null | grep -E "JPEG|PNG|WEBP" | head -n 6'
```

If something is missing, installation is **one-off and manual** inside proot (needs network once; image processing stays offline afterwards):

```bash
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y imagemagick ffmpeg'
```

If yours is ImageMagick v7, replace `convert` with `magick` and `identify` with `magick identify`. If `WEBP` does not appear in `convert -list format`, use JPEG/PNG or the `ffmpeg -c:v libwebp` route.

### Pick a tool

| Need | Tool | Why |
| --- | --- | --- |
| Inspect dimensions, format and weight | `identify -format`, `stat -c%s` | Exact numbers before and after. |
| Resize and crop | `convert -resize`, `-crop` | Geometry control (`>`, `^`, `+repage`). |
| Fill a fixed canvas | `-gravity center -extent` | Centres the image without distortion. |
| Change format and drop EXIF | `convert ... -strip` | New file, no metadata. |
| Compress JPEG/PNG/WebP | `-quality`, `-define png:compression-level` | Predictable size/quality trade-off. |
| Batch variants | `for` + `convert` | Consistent names, originals untouched. |
| Probe video or use filters | `ffprobe`, `ffmpeg -vf scale` | Useful when the source is a video frame. |

### Workflow

1. **Ask for the image, operation and destination.** Do not guess the crop or size: if missing, propose defaults and wait for confirmation.
2. **Measure the original** with `identify`, `stat -c%s` and `sha256sum`. Record dimensions and bytes.
3. **Run the recipe** from `recetas.md` with quoted paths and output to a new file or directory.
4. **Verify the output**: `identify`, `stat`, `file` and an unchanged original hash. If the output grew, review quality and format.
5. **Report** the command, before/after dimensions and sizes, reduction percentage, warnings and output paths. Never delete or replace the original.

### Rules

- `-resize 1920x1920>` only shrinks; without `>` it can enlarge a small image.
- `-resize 1200x630^` covers the canvas and crops the excess; pair it with `-gravity center -extent 1200x630`.
- Avoid `!` in geometry: it distorts the image. Use `^`, `>` or `-extent` instead.
- Put `-auto-orient` **before** resizing when the photo has EXIF rotation.
- `-strip` removes EXIF, GPS and comments; for a detailed report use `image-metadata-scrubber`.
- JPEG has no transparency: convert with `-background white -alpha remove -alpha off`.
- Useful quality ranges: JPEG 82-88, WebP 78-85. PNG is lossless; compressing it may not save much.
- Use `mogrify` only on copies in a dedicated directory; never on the originals directory.
- Everything happens on the phone: no CDNs, no uploads and no remote services.

Read `recetas.md` for exact commands: inspection, resize, crop, formats, compression, variants, batch, contact sheet, verification and common issues.
