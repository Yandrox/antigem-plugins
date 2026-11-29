# Recetas de image pipeline / Image pipeline recipes

## ES

Sustituye `<entrada.jpg>` por una ruta real entre comillas. Todas las recetas escriben en `$OUTDIR` y dejan el original intacto. Si tu ImageMagick es v7, cambia `convert` por `magick` e `identify` por `magick identify`.

Antes de empezar, guarda una referencia del original:

```bash
IN="<entrada.jpg>"
OUTDIR="salida"
mkdir -p "$OUTDIR"
sha256sum "$IN" > "$OUTDIR/original.sha256"
stat -c '%n: %s bytes' "$IN"
identify -format '%f %wx%h %[colorspace] %b\n' "$IN"
```

### 1. Inspeccionar

```bash
identify "$IN"
identify -format '%f | %m | %wx%h | %[colorspace] | %b\n' "$IN"
file "$IN"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$IN"
```

`%m` es el formato, `%w x %h` las dimensiones y `%b` el peso que muestra ImageMagick. Si la foto viene torcida por EXIF, `-auto-orient` debe ir antes de cualquier resize.

### 2. Redimensionar

Solo reducir, sin agrandar (las comillas evitan que el shell interprete `>`):

```bash
convert "$IN" -auto-orient -resize '1920x1920>' -strip -quality 85 "$OUTDIR/reducida.jpg"
```

Ancho fijo, alto fijo o porcentaje:

```bash
convert "$IN" -auto-orient -resize 1200x -strip -quality 85 "$OUTDIR/ancho-1200.jpg"
convert "$IN" -auto-orient -resize x630 -strip -quality 85 "$OUTDIR/alto-630.jpg"
convert "$IN" -auto-orient -resize 50% -strip -quality 85 "$OUTDIR/mitad.jpg"
```

Con ffmpeg (el `-2` mantiene la altura par, necesario para muchos códecs):

```bash
ffmpeg -y -i "$IN" -vf "scale='min(1920,iw)':-2" -q:v 3 "$OUTDIR/reducida-ffmpeg.jpg"
```

### 3. Recortar

Región concreta (`ancho x alto + x + y`) y recorte centrado:

```bash
convert "$IN" -crop 1200x630+100+50 +repage "$OUTDIR/recorte.jpg"
convert "$IN" -gravity center -crop 1200x630+0+0 +repage "$OUTDIR/centrado.jpg"
```

Cubrir un lienzo sin deformar (redimensiona, recorta el sobrante y centra):

```bash
convert "$IN" -auto-orient -resize '1200x630^' -gravity center -extent 1200x630 -strip -quality 85 "$OUTDIR/cover.jpg"
```

Con ffmpeg:

```bash
ffmpeg -y -i "$IN" -vf "crop=1200:630:100:50" -q:v 3 "$OUTDIR/recorte-ffmpeg.jpg"
```

`+repage` evita que el recorte arrastre un desplazamiento de lienzo a las siguientes operaciones.

### 4. Cambiar formato

```bash
convert "$IN" -strip "$OUTDIR/copia.png"
convert "$IN" -strip -background white -alpha remove -alpha off -quality 88 "$OUTDIR/plano.jpg"
convert -list format | grep -i webp || echo 'WEBP no disponible: usa JPEG/PNG o ffmpeg'
convert "$IN" -strip -quality 82 "$OUTDIR/imagen.webp"
ffmpeg -y -i "$IN" -c:v libwebp -quality 85 "$OUTDIR/imagen-ffmpeg.webp"
```

JPEG no guarda canal alfa: sin `-background white -alpha remove -alpha off`, un PNG transparente puede salir con fondos negros.

### 5. Comprimir

JPEG (perfil de calidad explícito, sin metadatos):

```bash
ANTES=$(stat -c%s "$IN")
convert "$IN" -strip -interlace Plane -sampling-factor 4:2:0 -quality 82 "$OUTDIR/optimizada.jpg"
DESPUES=$(stat -c%s "$OUTDIR/optimizada.jpg")
printf 'jpeg antes=%s despues=%s ahorro=%s%%\n' "$ANTES" "$DESPUES" "$(( (ANTES - DESPUES) * 100 / ANTES ))"
```

PNG (sin pérdidas; a veces el ahorro es pequeño):

```bash
convert "$IN" -strip -define png:compression-level=9 -define png:compression-filter=5 "$OUTDIR/optimizada.png"
```

WebP:

```bash
convert "$IN" -strip -quality 80 -define webp:method=6 "$OUTDIR/optimizada.webp"
```

Sube la calidad si ves artefactos; baja el `method` de WebP si tarda demasiado.

### 6. Variantes thumbnail / hero / social

```bash
convert "$IN" -auto-orient -strip -resize '256x256^' -gravity center -extent 256x256 -quality 85 "$OUTDIR/thumbnail.jpg"
convert "$IN" -auto-orient -strip -resize '1600x900^' -gravity center -extent 1600x900 -quality 85 "$OUTDIR/hero.jpg"
convert "$IN" -auto-orient -strip -resize '1200x630^' -gravity center -extent 1200x630 -quality 85 "$OUTDIR/social.jpg"
identify -format '%f %wx%h %b\n' "$OUTDIR"/{thumbnail,hero,social}.jpg
```

Si prefieres que se vea la imagen completa con margen en vez de recortarla:

```bash
convert "$IN" -auto-orient -resize 1200x630 -background white -gravity center -extent 1200x630 -strip -quality 85 "$OUTDIR/social-con-margen.jpg"
```

`^` puede agrandar una imagen pequeña; comprueba las dimensiones resultantes antes de usarla en producción.

### 7. Lote de imágenes

```bash
for img in *.jpg *.jpeg *.png; do
  [ -e "$img" ] || continue
  base="${img%.*}"
  convert "$img" -auto-orient -strip -resize '1280x1280>' -quality 84 "$OUTDIR/${base}_web.jpg"
done
identify -format '%f %wx%h %b\n' "$OUTDIR"/*_web.jpg
```

Los archivos de entrada quedan donde están; las salidas llevan el sufijo `_web.jpg` dentro de `$OUTDIR`.

### 8. Contact sheet para revisar

```bash
montage "$OUTDIR/thumbnail.jpg" "$OUTDIR/hero.jpg" "$OUTDIR/social.jpg" \
  -thumbnail 320x180 -tile 3x1 -geometry +8+8 -background '#1f2937' "$OUTDIR/contact-sheet.png"
```

### 9. Verificación antes/después

```bash
sha256sum -c "$OUTDIR/original.sha256"
shopt -s nullglob
for f in "$IN" "$OUTDIR"/*; do
  [ -f "$f" ] || continue
  identify -format '%f | %wx%h | %m | %b\n' "$f"
done
stat -c '%n %s bytes' "$IN" "$OUTDIR/thumbnail.jpg" "$OUTDIR/hero.jpg" "$OUTDIR/social.jpg"
```

`sha256sum -c` debe decir `OK`: si el original cambió, para. Compara dimensiones, formato y bytes de cada salida antes de darla por buena.

### Problemas comunes

| Síntoma | Causa | Acción |
| --- | --- | --- |
| `convert: command not found` | ImageMagick no instalado o es v7. | Instala `imagemagick` una vez o usa `magick`. |
| `ffmpeg: command not found` | ffmpeg no instalado. | Instala `ffmpeg` una vez en proot. |
| `not authorized` al convertir | Política de ImageMagick para PDF/PS. | No edites la política global: trabaja con JPEG/PNG. |
| La imagen salió más grande | `-resize` sin `>` agrandó la foto. | Añade `>` a la geometría. |
| La imagen está deformada | Se usó `!` o un `extent` sin resize previo. | Usa `^` y `-extent` con `-gravity center`. |
| Fondo negro al pasar PNG a JPEG | Canal alfa sin aplanar. | Añade `-background white -alpha remove -alpha off`. |
| La foto sigue torcida | EXIF de rotación aplicado después del resize. | Pon `-auto-orient` al principio. |
| `WEBP` no aparece en `-list format` | Build sin soporte WebP. | Usa `ffmpeg -c:v libwebp` o JPEG/PNG. |
| Poco espacio | Múltiples variantes grandes. | Revisa `df -h` y reduce calidad o tamaño. |

## EN

Replace `<input.jpg>` with a real quoted path. Every recipe writes into `$OUTDIR` and leaves the original intact. If yours is ImageMagick v7, replace `convert` with `magick` and `identify` with `magick identify`.

Save a reference of the original first:

```bash
IN="<input.jpg>"
OUTDIR="output"
mkdir -p "$OUTDIR"
sha256sum "$IN" > "$OUTDIR/original.sha256"
stat -c '%n: %s bytes' "$IN"
identify -format '%f %wx%h %[colorspace] %b\n' "$IN"
```

### 1. Inspect

```bash
identify "$IN"
identify -format '%f | %m | %wx%h | %[colorspace] | %b\n' "$IN"
file "$IN"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$IN"
```

`%m` is the format, `%w x %h` the dimensions and `%b` ImageMagick's size. If EXIF rotation makes the photo look tilted, put `-auto-orient` before any resize.

### 2. Resize

Shrink only, never enlarge (quotes stop the shell from interpreting `>`):

```bash
convert "$IN" -auto-orient -resize '1920x1920>' -strip -quality 85 "$OUTDIR/resized.jpg"
```

Fixed width, fixed height or percentage:

```bash
convert "$IN" -auto-orient -resize 1200x -strip -quality 85 "$OUTDIR/width-1200.jpg"
convert "$IN" -auto-orient -resize x630 -strip -quality 85 "$OUTDIR/height-630.jpg"
convert "$IN" -auto-orient -resize 50% -strip -quality 85 "$OUTDIR/half.jpg"
```

With ffmpeg (the `-2` keeps an even height, required by many codecs):

```bash
ffmpeg -y -i "$IN" -vf "scale='min(1920,iw)':-2" -q:v 3 "$OUTDIR/resized-ffmpeg.jpg"
```

### 3. Crop

Specific region (`width x height + x + y`) and centred crop:

```bash
convert "$IN" -crop 1200x630+100+50 +repage "$OUTDIR/crop.jpg"
convert "$IN" -gravity center -crop 1200x630+0+0 +repage "$OUTDIR/center-crop.jpg"
```

Cover a canvas without distortion (resize, crop the excess and centre):

```bash
convert "$IN" -auto-orient -resize '1200x630^' -gravity center -extent 1200x630 -strip -quality 85 "$OUTDIR/cover.jpg"
```

With ffmpeg:

```bash
ffmpeg -y -i "$IN" -vf "crop=1200:630:100:50" -q:v 3 "$OUTDIR/crop-ffmpeg.jpg"
```

`+repage` prevents the crop from carrying a canvas offset into later operations.

### 4. Change format

```bash
convert "$IN" -strip "$OUTDIR/copy.png"
convert "$IN" -strip -background white -alpha remove -alpha off -quality 88 "$OUTDIR/flat.jpg"
convert -list format | grep -i webp || echo 'WEBP unavailable: use JPEG/PNG or ffmpeg'
convert "$IN" -strip -quality 82 "$OUTDIR/image.webp"
ffmpeg -y -i "$IN" -c:v libwebp -quality 85 "$OUTDIR/image-ffmpeg.webp"
```

JPEG has no alpha channel: without `-background white -alpha remove -alpha off`, a transparent PNG may come out with black backgrounds.

### 5. Compress

JPEG (explicit quality profile, no metadata):

```bash
BEFORE=$(stat -c%s "$IN")
convert "$IN" -strip -interlace Plane -sampling-factor 4:2:0 -quality 82 "$OUTDIR/optimized.jpg"
AFTER=$(stat -c%s "$OUTDIR/optimized.jpg")
printf 'jpeg before=%s after=%s saved=%s%%\n' "$BEFORE" "$AFTER" "$(( (BEFORE - AFTER) * 100 / BEFORE ))"
```

PNG (lossless; savings can be small):

```bash
convert "$IN" -strip -define png:compression-level=9 -define png:compression-filter=5 "$OUTDIR/optimized.png"
```

WebP:

```bash
convert "$IN" -strip -quality 80 -define webp:method=6 "$OUTDIR/optimized.webp"
```

Raise quality if you see artifacts; lower WebP `method` if it takes too long.

### 6. thumbnail / hero / social variants

```bash
convert "$IN" -auto-orient -strip -resize '256x256^' -gravity center -extent 256x256 -quality 85 "$OUTDIR/thumbnail.jpg"
convert "$IN" -auto-orient -strip -resize '1600x900^' -gravity center -extent 1600x900 -quality 85 "$OUTDIR/hero.jpg"
convert "$IN" -auto-orient -strip -resize '1200x630^' -gravity center -extent 1200x630 -quality 85 "$OUTDIR/social.jpg"
identify -format '%f %wx%h %b\n' "$OUTDIR"/{thumbnail,hero,social}.jpg
```

If you prefer the whole image with margins instead of a crop:

```bash
convert "$IN" -auto-orient -resize 1200x630 -background white -gravity center -extent 1200x630 -strip -quality 85 "$OUTDIR/social-with-margins.jpg"
```

`^` can enlarge a small image; check the resulting dimensions before using it in production.

### 7. Batch of images

```bash
for img in *.jpg *.jpeg *.png; do
  [ -e "$img" ] || continue
  base="${img%.*}"
  convert "$img" -auto-orient -strip -resize '1280x1280>' -quality 84 "$OUTDIR/${base}_web.jpg"
done
identify -format '%f %wx%h %b\n' "$OUTDIR"/*_web.jpg
```

Input files stay where they are; outputs get the `_web.jpg` suffix inside `$OUTDIR`.

### 8. Contact sheet for review

```bash
montage "$OUTDIR/thumbnail.jpg" "$OUTDIR/hero.jpg" "$OUTDIR/social.jpg" \
  -thumbnail 320x180 -tile 3x1 -geometry +8+8 -background '#1f2937' "$OUTDIR/contact-sheet.png"
```

### 9. Before/after verification

```bash
sha256sum -c "$OUTDIR/original.sha256"
shopt -s nullglob
for f in "$IN" "$OUTDIR"/*; do
  [ -f "$f" ] || continue
  identify -format '%f | %wx%h | %m | %b\n' "$f"
done
stat -c '%n %s bytes' "$IN" "$OUTDIR/thumbnail.jpg" "$OUTDIR/hero.jpg" "$OUTDIR/social.jpg"
```

`sha256sum -c` must say `OK`: if the original changed, stop. Compare dimensions, format and bytes of each output before accepting it.

### Common issues

| Symptom | Cause | Action |
| --- | --- | --- |
| `convert: command not found` | ImageMagick missing or v7. | Install `imagemagick` once or use `magick`. |
| `ffmpeg: command not found` | ffmpeg missing. | Install `ffmpeg` once in proot. |
| `not authorized` when converting | ImageMagick policy for PDF/PS. | Do not edit the global policy: work with JPEG/PNG. |
| Output became larger | `-resize` without `>` enlarged the photo. | Add `>` to the geometry. |
| Distorted image | `!` used, or `extent` without a prior resize. | Use `^` and `-extent` with `-gravity center`. |
| Black background converting PNG to JPEG | Alpha channel not flattened. | Add `-background white -alpha remove -alpha off`. |
| Photo still tilted | EXIF rotation applied after resizing. | Put `-auto-orient` first. |
| `WEBP` absent from `-list format` | Build without WebP support. | Use `ffmpeg -c:v libwebp` or JPEG/PNG. |
| Low disk space | Several large variants. | Check `df -h` and reduce quality or size. |
