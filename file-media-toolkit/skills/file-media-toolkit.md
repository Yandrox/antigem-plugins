---
id: file-media-toolkit
name: File & Media Toolkit
description: "ES: Kit offline unificado para archivos/media. Úsalo para inspeccionar/planear/reportar archivos ZIP/TAR/TAR.GZ de forma segura, y para recetas locales (proot) de PDF, OCR offline y subsetting de fuentes. EN: Unified offline file/media toolkit. Use it to safely inspect/plan/report ZIP/TAR/TAR.GZ archives, and for local (proot) recipes for PDF, offline OCR and font subsetting."
---

# File & Media Toolkit

## Qué incluye / What's included
- **ZIP Archive Explorer** (`archive_list`, `archive_plan`, `archive_report`) — ver `zip-archive-explorer.md`.
- **PDF Toolkit** (recetas proot: qpdf/poppler/gs) — ver `pdf-toolkit.md`.
- **OCR Offline Recipe** (recetas proot: tesseract/imagemagick) — ver `ocr-offline-recipe.md`.
- **Font Subsetter** (recetas proot: fontTools/pyftsubset) — ver `font-subsetter.md`.

## Reglas comunes / Common rules
- Offline/local. No red.
- No extraigas/ejecutes comandos destructivos sin revisión; preserva originales.
- Para ZIP/TAR usa las tools (list/plan/report) antes de extraer; respeta hallazgos de seguridad (path traversal, enlaces, etc.).
- Para recetas proot, verifica dependencias y confirma comandos antes de ejecutarlos.
