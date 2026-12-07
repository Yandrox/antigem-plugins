# Image Toolkit

- **ID / ID:** `image-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (15 tools)
- **Path / Ruta:** `image-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado de imágenes y SVG para AntiGem: inspecciona/limpia metadatos (JPEG/PNG), extrae paletas y contraste WCAG, corta sprite sheets, anota capturas, genera gráficos SVG y assets (fondos/iconos/stickers) sin red. Incluye recetas locales de image-pipeline (ImageMagick/ffmpeg).
- **EN:** Unified offline image & SVG toolkit for AntiGem: inspect/scrub metadata (JPEG/PNG), extract palettes and WCAG contrast, cut sprite sheets, annotate screenshots, generate SVG charts and assets (backgrounds/icons/stickers) with no network. Includes local image-pipeline recipes (ImageMagick/ffmpeg).

## Permissions / Permisos

- Permissions / Permisos: storage, antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `image_meta_inspect` | ES: Lee un JPEG o PNG local sin modificarlo y devuelve sus metadatos (EXIF, GPS, XMP, IPTC, tEXt, eXIf, tIME) con origen, valor y gravedad, más un resumen. EN: Read a local JPEG or PNG without modifying it and return its metadata (EXIF, GPS, XMP, IPTC, tEXt, eXIf, tIME) with source, value and severity, plus a summary. |
| `image_meta_scrub` | ES: Escribe una copia limpia del JPEG o PNG en una ruta nueva, conserva el original en una copia y verifica que no queden metadatos. Por defecto solo previsualiza; nunca sobrescribe archivos existentes. EN: Write a clean copy of the JPEG or PNG to a new path, preserve the original as a backup and verify that no metadata remains. Previews by default; never overwrites existing files. |
| `image_meta_report` | ES: Genera un informe Markdown bilingüe del antes y el después; previsualiza por defecto y puede escribir el .md. EN: Produce a bilingual Markdown before/after report; previews by default and can write the .md file. |
| `palette_extract` | ES: Analiza una imagen local, agrupa sus colores dominantes, asigna los roles dominant/surface/primary/accent con texto legible, calcula ratios WCAG y devuelve tokens y CSS. Por defecto solo previsualiza; escribe JSON y CSS solo con dry_run:false y una ruta de salida. / EN: Analyse a local image, cluster its dominant colors, assign dominant/surface/primary/accent roles with readable text, compute WCAG ratios and return tokens and CSS. Previews by default; writes JSON and CSS only with dry_run:false and an output path. |
| `palette_check` | ES: Calcula el contraste WCAG 2.x entre dos colores hex (#RGB o #RRGGBB) y devuelve el ratio y si cumplen AA, AAA, texto grande y legibilidad. Solo lectura; no analiza imágenes ni escribe archivos. / EN: Compute the WCAG 2.x contrast between two hex colors (#RGB or #RRGGBB) and return the ratio plus whether they meet AA, AAA, large text and readability. Read-only; it does not analyse images or write files. |
| `sprite_split` | ES: Lee la cabecera de un sprite sheet local (PNG, JPEG o WebP), valida la rejilla o lista de frames contra el tamaño real y devuelve el mapa JSON con nombre, rect, duración y totales. Con output y dry_run:false escribe el .json y crea un .bak si ya existía. / EN: Read a local sprite sheet header (PNG, JPEG or WebP), validate the grid or frame list against the real size and return the JSON map with name, rect, duration and totals. With output and dry_run:false it writes the .json and creates a .bak if it already existed. |
| `annotation_svg` | ES: Genera un overlay SVG transparente sobre la captura local, con flechas, rectángulos, elipses, números y texto. Lee las dimensiones del archivo si no se indican. No modifica la imagen; previsualiza por defecto. EN: Generate a transparent SVG overlay for a local screenshot with arrows, rectangles, ellipses, numbers and text. Reads dimensions from the file when omitted. Never modifies the image; previews by default. |
| `annotation_page` | ES: Crea un visor HTML offline con la imagen original y el overlay superpuesto, un interruptor para mostrar/ocultar la capa y una comparación lado a lado. Referencia la imagen por ruta relativa o la incrusta en base64. EN: Create an offline HTML viewer with the original image and the overlay, a toggle to show/hide the layer and a side-by-side comparison. References the image by relative path or embeds it as base64. |
| `annotation_report` | ES: Genera un informe Markdown bilingüe para un bug con la lista de anotaciones, rutas del SVG y del visor, notas y checklist de verificación. Previsualiza por defecto. EN: Produce a bilingual Markdown bug report with the annotation list, SVG and viewer paths, notes and a verification checklist. Previews by default. |
| `chart_render` | ES: Genera un gráfico SVG offline (bar, line, area, donut, scatter o sparkline) con escalas, ejes y tooltips accesibles; devuelve svg, dataUri y estadísticas. Usa chart_palette si necesitas colores validados. No dibuja mapas ni diagrams de Gantt. EN: Generate an offline SVG chart (bar, line, area, donut, scatter or sparkline) with scales, axes and accessible tooltips; returns svg, dataUri and stats. Use chart_palette for validated colours. It does not draw maps or Gantt charts. |
| `chart_palette` | ES: Genera una paleta de colores para gráficos con ratios de contraste WCAG calculados sobre un fondo; devuelve hex, variables CSS y una muestra SVG. EN: Generate a chart colour palette with WCAG contrast ratios against a background; returns hex values, CSS variables and an SVG swatch. |
| `asset_palette` | ES: Crea paletas de color (armonías o presets) con vista previa SVG y data URI. EN: Create color palettes (harmonies or presets) with SVG preview and data URI. |
| `asset_background` | ES: Genera fondos SVG offline: degradado, rejilla, halftone, olas, blobs, franjas o papel. EN: Generate offline SVG backgrounds: gradient, grid, halftone, waves, blobs, stripes or paper. |
| `asset_icon` | ES: Genera iconos SVG con formas listas (estrella, corazón, rayo, check, flecha, escudo, play, chat, casa, más). EN: Generate SVG icons from ready shapes (star, heart, bolt, check, arrow, shield, play, chat, home, plus). |
| `asset_sticker` | ES: Crea stickers SVG con borde troquelado, doble sombra y texto, sobre papel o tapete de corte. EN: Create SVG stickers with die-cut border, two-tier shadow and text, on paper or cutting mat. |

## Skills

- `skills/assets-sin-flow.md`
- `skills/assets-sin-flow/paletas.md`
- `skills/assets-sin-flow/recetas.md`
- `skills/color-palette-extractor.md`
- `skills/color-palette-extractor/paletas.md`
- `skills/graficos-svg.md`
- `skills/graficos-svg/accesibilidad.md`
- `skills/graficos-svg/miniapps.md`
- `skills/graficos-svg/tipos.md`
- `skills/image-metadata-scrubber.md`
- `skills/image-metadata-scrubber/formatos.md`
- `skills/image-pipeline.md`
- `skills/image-pipeline/recetas.md`
- `skills/image-toolkit.md`
- `skills/screenshot-annotator.md`
- `skills/screenshot-annotator/figuras.md`
- `skills/sprite-sheet-cutter.md`
- `skills/sprite-sheet-cutter/rejillas.md`

## Usage / Uso

- Install/enable the plugin in AntiGem, then call its MCP tools from an agent that has this plugin available. / Instala/habilita el plugin en AntiGem y llama sus tools MCP desde un agente que lo tenga disponible.
- Validate inputs and review results before applying destructive or remote actions. / Valida entradas y revisa resultados antes de aplicar acciones destructivas o remotas.

## Notes / Notas

- Offline-first; no secrets/credentials should be committed. / Offline-first; no se deben commitear secretos/credenciales.
- Catalog source of truth: `antigem-plugins.json` + this plugin's `manifest.json`. / Fuente de verdad del catálogo: `antigem-plugins.json` + el `manifest.json` del plugin.

## Validation / Validación

```bash
python3 scripts/validate_repo.py
```
