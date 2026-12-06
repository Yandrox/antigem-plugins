---
id: image-toolkit
name: Image Toolkit
description: "ES: Kit offline unificado de imagen/SVG en AntiGem. Úsalo para: inspeccionar o limpiar metadatos (EXIF/GPS/XMP/IPTC/tEXt) de JPEG/PNG, extraer paletas y comprobar contraste WCAG desde una imagen, cortar sprite sheets, anotar capturas sin modificarlas, generar gráficos SVG y assets (fondos/iconos/stickers) y aplicar recetas locales de image-pipeline (ImageMagick/ffmpeg). EN: Unified offline image/SVG toolkit for AntiGem. Use it to inspect or scrub JPEG/PNG metadata (EXIF/GPS/XMP/IPTC/tEXt), extract palettes and check WCAG contrast from an image, cut sprite sheets, annotate screenshots without modifying them, generate SVG charts and assets (backgrounds/icons/stickers), and apply local image-pipeline recipes (ImageMagick/ffmpeg)."
---

# Image Toolkit / Kit de imagen unificado

ES: Este plugin unifica herramientas de imagen/SVG que antes estaban separadas. Mantiene las mismas tools y flujos; elige la capacidad por tarea.
EN: This plugin unifies image/SVG tools that used to be separate. It keeps the same tools and workflows; pick the capability by task.

## Qué incluye / What's included

- **Metadata scrubber** (`image_meta_inspect`, `image_meta_scrub`, `image_meta_report`) — ver `image-metadata-scrubber.md`.
- **Color palette & contrast** (`palette_extract`, `palette_check`) — ver `color-palette-extractor.md`.
- **Sprite sheet cutter** (`sprite_split`) — ver `sprite-sheet-cutter.md`.
- **Screenshot annotator** (`annotation_svg`, `annotation_page`, `annotation_report`) — ver `screenshot-annotator.md`.
- **Chart Craft SVG** (`chart_render`, `chart_palette`) — ver `graficos-svg.md`.
- **Local assets SVG** (`asset_palette`, `asset_background`, `asset_icon`, `asset_sticker`) — ver `assets-sin-flow.md`.
- **Image pipeline recipes** (ImageMagick/ffmpeg, proot/local) — ver `image-pipeline.md`.

## Reglas comunes / Common rules

- Offline/local. No red, no CDNs.
- Nunca sobrescribe archivos existentes; usa `dry_run` cuando exista.
- Conserva originales (backup/copia) antes de escribir derivados.
- Para render/recorte/conversión raster real (ImageMagick/ffmpeg) usa las recetas de `image-pipeline`; las tools de este plugin generan/analizan SVG/JSON/metadatos y operaciones JS seguras.
- Verifica el resultado (dimensiones, tamaño, metadatos, conteo de frames, contraste) antes de dar por terminado.
