---
name: Reductor de fuentes / Font subsetter
description: ES: Reduce fuentes tipográficas offline en proot con fontTools: genera un subconjunto por texto o por caracteres usados en un proyecto, exporta TTF/WOFF/WOFF2 y verifica glifos faltantes. Solo skills, sin subir fuentes. EN: Reduce fonts offline in proot with fontTools: subset by text or by characters used in a project, export TTF/WOFF/WOFF2 and verify missing glyphs. Skills only, no font uploads.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `file-media-toolkit` (File & Media Toolkit). / This skill is now part of the unified `file-media-toolkit` plugin (File & Media Toolkit).

# Reductor de fuentes / Font subsetter

## ES

Esta skill **no tiene tools propias**: usa el terminal local dentro de proot (Ubuntu) y `fontTools` (`pyftsubset`, `ttx` y scripts pequeños de Python). Sirve para generar una fuente que contenga **solo los glifos que usas**, sin subir la tipografía a servicios web.

**Regla de oro:** nunca sobrescribas la fuente original. Escribe el resultado en un archivo nuevo, conserva la licencia de la fuente y verifica los glifos antes de usarla.

### Cuándo usarla

- Una mini app solo usa unos pocos títulos o caracteres y la fuente completa pesa demasiado.
- Quieres incrustar una WOFF2 en un proyecto y mantener el texto visible.
- Un sitio o documentación usa solo ASCII, números y puntuación básica.
- Necesitas extraer los caracteres reales de un proyecto HTML/CSS/JS/MD antes de recortar.
- Quieres comprobar qué glifos faltan antes de publicar.

### Comprobar el entorno

```bash
proot-distro login ubuntu -- bash -lc 'for c in python3 pyftsubset ttx; do printf "%-10s " "$c"; command -v "$c" || echo FALTA; done; python3 - <<\"PY\"\ntry:\n import fontTools, brotli\n print(\"fonttools\",fontTools.__version__,\"brotli\",brotli.__version__)\nexcept Exception as e:\n print(\"MISSING\",e)\nPY'
```

Instalación **única y manual** dentro de proot (requiere red una vez; el subsetting posterior es offline):

```bash
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y python3 python3-pip && python3 -m pip install --upgrade \"fonttools[woff]\" brotli'
```

`brotli` es necesario para WOFF2. Si solo vas a generar TTF/WOFF, basta `fonttools`.

### Elegir salida

| Formato | Cuándo |
| --- | --- |
| `woff2` | Web y mini apps modernas; suele ser el más pequeño. |
| `woff` | Compatibilidad web más amplia. |
| `ttf` | Pruebas locales, depuración o cuando otro paso necesita TTF. |

### Flujo de trabajo

1. **Pide la fuente, el texto o el alcance.** No adivines qué caracteres conservar. Pregunta si hay requisitos legales de la licencia y si hacen falta mayúsculas, acentos, números, símbolos o varios idiomas.
2. **Copia/ubica la fuente** y guarda tamaño y hash: `sha256sum`, `wc -c`.
3. **Define el conjunto de caracteres.** Usa texto literal, un archivo Unicode (`U+0020-007E`) o la extracción de caracteres del proyecto (receta en `comandos.md`).
4. **Ejecuta el subsetting** a un archivo nuevo con `pyftsubset`. Incluye siempre `--layout-features='*'` salvo que el usuario pida recorte agresivo.
5. **Verifica**: tamaño antes/después, glifos presentes, y una prueba visual/render si el entorno la permite. Si falta un glifo, amplía el conjunto y repite.
6. **Informa** con fuente origen, formato, número/tipo de caracteres incluidos, comando, tamaño antes/después y ruta de salida. No borres el original.

### Reglas

- No subas fuentes a convertidores web: todo ocurre localmente.
- Conserva los avisos de licencia de la fuente; el subsetting técnico no concede derechos de distribución.
- Incluye siempre espacio y los caracteres invisibles que uses (NBSP `U+00A0`, salto de línea si aplica). Para texto de interfaz incluye también dígitos y puntuación común.
- Si la fuente tiene varios estilos (Regular/Bold/Italic), subsetea **cada archivo** por separado con el mismo conjunto.
- `--unicodes="*"` no reduce nada: es solo para cambiar formato. Para reducir hay que pasar `--text`, `--text-file`, `--unicodes` concretos o `--glyphs`.
- WOFF2 necesita `brotli`; si falla la compresión, instala `brotli` o genera WOFF/TTF.
- Una fuente subseteada que pierde glifos puede mostrar tofu o fallback. Verifica con el texto real antes de publicar.

Lee `comandos.md` para los comandos exactos, extracción de caracteres, verificación de glifos faltantes, lotes y resolución de problemas.

## EN

This skill **has no tools of its own**: it uses the local terminal inside proot (Ubuntu) and `fontTools` (`pyftsubset`, `ttx` and small Python scripts). It creates a font that contains **only the glyphs you use**, without uploading the typeface to web services.

**Golden rule:** never overwrite the original font. Write the result to a new file, keep the font license notices and verify glyphs before using it.

### When to use it

- A mini app uses only a few headings or characters and the full font is too large.
- You want to embed a WOFF2 in a project and keep text visible.
- A site or docs uses only ASCII, numbers and basic punctuation.
- You need to extract the real characters from an HTML/CSS/JS/MD project before subsetting.
- You want to check which glyphs are missing before publishing.

### Check the environment

```bash
proot-distro login ubuntu -- bash -lc 'for c in python3 pyftsubset ttx; do printf "%-10s " "$c"; command -v "$c" || echo MISSING; done; python3 - <<\"PY\"\ntry:\n import fontTools, brotli\n print(\"fonttools\",fontTools.__version__,\"brotli\",brotli.__version__)\nexcept Exception as e:\n print(\"MISSING\",e)\nPY'
```

One-time **manual** install inside proot (needs network once; later subsetting is offline):

```bash
proot-distro login ubuntu -- bash -lc 'apt-get update && apt-get install -y python3 python3-pip && python3 -m pip install --upgrade \"fonttools[woff]\" brotli'
```

`brotli` is required for WOFF2. For TTF/WOFF only, `fonttools` is enough.

### Choose the output

| Format | When |
| --- | --- |
| `woff2` | Modern web and mini apps; usually smallest. |
| `woff` | Broader web compatibility. |
| `ttf` | Local tests, debugging or when another step needs TTF. |

### Workflow

1. **Ask for the font, the text or the scope.** Do not guess which characters to keep. Ask about license requirements and whether uppercase, accents, numbers, symbols or multiple languages are needed.
2. **Copy/locate the font** and record size and hash: `sha256sum`, `wc -c`.
3. **Define the character set.** Use literal text, a Unicode file (`U+0020-007E`) or project character extraction (recipe in `comandos.md`).
4. **Run subsetting** to a new file with `pyftsubset`. Keep `--layout-features='*'` unless the user asked for aggressive trimming.
5. **Verify**: before/after size, present glyphs, and a visual/render test when possible. If a glyph is missing, widen the set and repeat.
6. **Report** source font, format, included characters/count, command, before/after size and output path. Do not delete the original.

### Rules

- Do not upload fonts to web converters: everything happens locally.
- Keep the font's license notices; technical subsetting does not grant distribution rights.
- Always include space and any invisible characters you use (NBSP `U+00A0`, line breaks if relevant). For UI text also include digits and common punctuation.
- If the font has several styles (Regular/Bold/Italic), subset **each file** separately with the same set.
- `--unicodes="*"` does not reduce anything: it only changes format. To reduce you must pass `--text`, `--text-file`, concrete `--unicodes` or `--glyphs`.
- WOFF2 needs `brotli`; if compression fails, install `brotli` or generate WOFF/TTF.
- A subset font that loses glyphs may show tofu or fallback. Verify with the real text before publishing.

Read `comandos.md` for exact commands, character extraction, missing-glyph checks, batches and troubleshooting.
