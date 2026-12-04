# Comandos de subsetting / Subsetting commands

## ES

Sustituye `<fuente.ttf>` y `<salida.woff2>` por rutas reales entre comillas. Todas las recetas escriben un archivo **nuevo**.

### 1. Inspeccionar la fuente

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
font = TTFont("<fuente.ttf>")
cmap = font.getBestCmap() or {}
print("glyphs:", len(font.getGlyphOrder()))
print("chars:", len(cmap))
print("tables:", ",".join(sorted(font.keys())[:12]))
print("name:", font["name"].getDebugName(1), "/", font["name"].getDebugName(2))
PY
wc -c "<fuente.ttf>"
sha256sum "<fuente.ttf>"
```

Para ver si una cadena concreta tiene cobertura:

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
text = "Hola, mundo 123 — ÁÉÍÓÚ ñ"
cmap = TTFont("<fuente.ttf>").getBestCmap() or {}
missing = sorted({ch for ch in text if ord(ch) not in cmap})
print("missing:", "".join(missing))
print("missing_codepoints:", [f"U+{ord(ch):04X}" for ch in missing])
PY
```

### 2. Subset por texto literal

```bash
pyftsubset "<fuente.ttf>" \
  --text="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:!?()[]{}'\"-_/áéíóúüñÁÉÍÓÚÜÑ¿¡@" \
  --layout-features='*' \
  --flavor=woff2 \
  --output-file="<salida.woff2>"
```

Para texto exacto de una UI (incluye espacios y saltos tal cual):

```bash
pyftsubset "<fuente.ttf>" --text-file="texto.txt" --layout-features='*' --flavor=woff2 --output-file="<salida.woff2>"
```

### 3. Subset por rangos Unicode

ASCII imprimible básico:

```bash
pyftsubset "<fuente.ttf>" --unicodes="U+0020-007E" --layout-features='*' --flavor=woff2 --output-file="<salida-ascii.woff2>"
```

ASCII + Latin-1 suplementario + Latin Extended-A (cubre español y muchos idiomas europeos):

```bash
pyftsubset "<fuente.ttf>" --unicodes="U+0020-007E,U+00A0-00FF,U+0100-017F" --layout-features='*' --flavor=woff2 --output-file="<salida-latin.woff2>"
```

Desde un archivo de rangos (uno por línea, también acepta comentarios con `#`):

```text
# latin-basico.txt
U+0020-007E
U+00A0-00FF
U+0100-017F
U+2013-2014
U+2018-201F
```

```bash
pyftsubset "<fuente.ttf>" --unicodes-file="latin-basico.txt" --layout-features='*' --flavor=woff2 --output-file="<salida.woff2>"
```

### 4. Extraer caracteres usados en un proyecto

Esto genera `chars.txt` con todos los caracteres únicos encontrados en archivos de texto del proyecto (revisa el resultado antes de usarlo):

```bash
python3 - <<'PY'
from pathlib import Path
root = Path('.')
exts = {'.html','.css','.js','.ts','.tsx','.jsx','.json','.md','.txt','.svg'}
chars = set()
for p in root.rglob('*'):
    if not p.is_file() or p.suffix.lower() not in exts: continue
    if any(part in {'.git','node_modules','dist','build'} for part in p.parts): continue
    try:
        chars.update(p.read_text(encoding='utf-8', errors='ignore'))
    except Exception:
        pass
# añade básicos que suelen faltar en el código fuente
chars.update(' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')
text = ''.join(sorted(chars))
Path('chars.txt').write_text(text, encoding='utf-8')
print('chars:', len(chars))
print('file: chars.txt')
PY
pyftsubset "<fuente.ttf>" --text-file="chars.txt" --layout-features='*' --flavor=woff2 --output-file="<salida.woff2>"
```

Para una mini app concreta, limita `root` a su carpeta.

### 5. Convertir formato sin reducir

```bash
pyftsubset "<fuente.ttf>" --unicodes="*" --layout-features='*' --flavor=woff2 --output-file="<salida.woff2>"
pyftsubset "<fuente.ttf>" --unicodes="*" --layout-features='*' --flavor=woff --output-file="<salida.woff>"
```

Esto **no** reduce el conjunto de glifos; solo cambia el contenedor.

### 6. Varias fuentes del mismo family

```bash
for f in Inter-Regular.ttf Inter-Bold.ttf Inter-Italic.ttf; do
  base="${f%.ttf}"
  pyftsubset "$f" --text-file="chars.txt" --layout-features='*' --flavor=woff2 --output-file="${base}.subset.woff2"
done
```

Usa el mismo `chars.txt` para que todos los estilos cubran el mismo texto.

### 7. Verificación

Tamaño antes/después:

```bash
ls -lh "<fuente.ttf>" "<salida.woff2>"
wc -c "<fuente.ttf>" "<salida.woff2>"
```

Glifos presentes y cobertura del texto esperado:

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
font = TTFont("<salida.woff2>")
cmap = font.getBestCmap() or {}
text = open('chars.txt', encoding='utf-8').read()
missing = sorted({ch for ch in text if ord(ch) not in cmap})
print("output_chars:", len(cmap))
print("missing:", len(missing))
print("missing_sample:", "".join(missing[:80]))
PY
```

Comprobar que no quedó vacío:

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
font = TTFont("<salida.woff2>")
print('glyphs:', len(font.getGlyphOrder()), 'chars:', len(font.getBestCmap() or {}))
PY
```

### 8. CSS de ejemplo

```css
@font-face {
  font-family: "MiFuente";
  src: url("./MiFuente.subset.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

Ajusta `font-weight`/`font-style` al archivo real. No declares un rango que el archivo no cubra.

### 9. Opciones útiles

| Opción | Efecto |
| --- | --- |
| `--layout-features='*'` | Conserva kerning, ligaduras y features OpenType. |
| `--layout-features='kern,liga'` | Conserva solo algunas features (más pequeño, más riesgo). |
| `--no-hinting` | Quita hinting; reduce tamaño, puede empeorar render pequeño. |
| `--desubroutinize` | A veces ayuda con CFF/OTF complejas. |
| `--with-zopfli` | Mejor compresión WOFF (más lento), no aplica a WOFF2. |
| `--harfbuzz-repacker` | Mejor repacking de GPOS/GSUB en fuentes complejas (si harfbuzz está disponible). |

Usa opciones agresivas solo si verificas el resultado visual.

### 10. Problemas comunes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `No module named fontTools` | fontTools no instalado. | Instala con `python3 -m pip install "fonttools[woff]" brotli`. |
| `brotli` / error al generar WOFF2 | Falta compresor. | `python3 -m pip install brotli` o usa `--flavor=woff`. |
| Cuadros/tofu en pantalla | Faltan glifos. | Amplía `--text-file`/`--unicodes`; revisa NBSP y acentos. |
| La fuente no baja de tamaño | Usaste `--unicodes="*"` o el texto incluye casi todo. | Pasa un conjunto concreto. |
| Falla con fuente variable | Subsetting variable requiere cuidado. | Prueba `--layout-features='*'` y revisa ejes; si no, usa instancia estática. |
| `pyftsubset: command not found` | No está en PATH. | Usa `python3 -m fontTools.subset ...` con los mismos argumentos. |
| Faltan iconos de una icon font | El texto no incluía PUA. | Extrae los codepoints usados (ej. `U+E000-F8FF`) o subset por `--glyphs`. |

## EN

Replace `<font.ttf>` and `<out.woff2>` with real quoted paths. Every recipe writes a **new** file.

### 1. Inspect the font

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
font = TTFont("<font.ttf>")
cmap = font.getBestCmap() or {}
print("glyphs:", len(font.getGlyphOrder()))
print("chars:", len(cmap))
print("tables:", ",".join(sorted(font.keys())[:12]))
print("name:", font["name"].getDebugName(1), "/", font["name"].getDebugName(2))
PY
wc -c "<font.ttf>"
sha256sum "<font.ttf>"
```

Check coverage for a specific string:

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
text = "Hello, world 123 — café"
cmap = TTFont("<font.ttf>").getBestCmap() or {}
missing = sorted({ch for ch in text if ord(ch) not in cmap})
print("missing:", "".join(missing))
print("missing_codepoints:", [f"U+{ord(ch):04X}" for ch in missing])
PY
```

### 2. Subset by literal text

```bash
pyftsubset "<font.ttf>" \
  --text="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:!?()[]{}'\"-_/@" \
  --layout-features='*' \
  --flavor=woff2 \
  --output-file="<out.woff2>"
```

For exact UI text (keeps spaces/newlines as-is):

```bash
pyftsubset "<font.ttf>" --text-file="text.txt" --layout-features='*' --flavor=woff2 --output-file="<out.woff2>"
```

### 3. Subset by Unicode ranges

Basic printable ASCII:

```bash
pyftsubset "<font.ttf>" --unicodes="U+0020-007E" --layout-features='*' --flavor=woff2 --output-file="<out-ascii.woff2>"
```

ASCII + Latin-1 Supplement + Latin Extended-A (covers Spanish and many European languages):

```bash
pyftsubset "<font.ttf>" --unicodes="U+0020-007E,U+00A0-00FF,U+0100-017F" --layout-features='*' --flavor=woff2 --output-file="<out-latin.woff2>"
```

From a ranges file (one per line, `#` comments allowed):

```text
# latin-basic.txt
U+0020-007E
U+00A0-00FF
U+0100-017F
U+2013-2014
U+2018-201F
```

```bash
pyftsubset "<font.ttf>" --unicodes-file="latin-basic.txt" --layout-features='*' --flavor=woff2 --output-file="<out.woff2>"
```

### 4. Extract characters used in a project

This builds `chars.txt` with every unique character found in project text files (review it before using):

```bash
python3 - <<'PY'
from pathlib import Path
root = Path('.')
exts = {'.html','.css','.js','.ts','.tsx','.jsx','.json','.md','.txt','.svg'}
chars = set()
for p in root.rglob('*'):
    if not p.is_file() or p.suffix.lower() not in exts: continue
    if any(part in {'.git','node_modules','dist','build'} for part in p.parts): continue
    try:
        chars.update(p.read_text(encoding='utf-8', errors='ignore'))
    except Exception:
        pass
# add basics that often don't appear in source
chars.update(' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')
text = ''.join(sorted(chars))
Path('chars.txt').write_text(text, encoding='utf-8')
print('chars:', len(chars))
print('file: chars.txt')
PY
pyftsubset "<font.ttf>" --text-file="chars.txt" --layout-features='*' --flavor=woff2 --output-file="<out.woff2>"
```

For a specific mini app, limit `root` to its folder.

### 5. Convert format without reducing

```bash
pyftsubset "<font.ttf>" --unicodes="*" --layout-features='*' --flavor=woff2 --output-file="<out.woff2>"
pyftsubset "<font.ttf>" --unicodes="*" --layout-features='*' --flavor=woff --output-file="<out.woff>"
```

This does **not** reduce the glyph set; it only changes the container.

### 6. Several fonts in the same family

```bash
for f in Inter-Regular.ttf Inter-Bold.ttf Inter-Italic.ttf; do
  base="${f%.ttf}"
  pyftsubset "$f" --text-file="chars.txt" --layout-features='*' --flavor=woff2 --output-file="${base}.subset.woff2"
done
```

Use the same `chars.txt` so every style covers the same text.

### 7. Verification

Before/after size:

```bash
ls -lh "<font.ttf>" "<out.woff2>"
wc -c "<font.ttf>" "<out.woff2>"
```

Present glyphs and expected-text coverage:

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
font = TTFont("<out.woff2>")
cmap = font.getBestCmap() or {}
text = open('chars.txt', encoding='utf-8').read()
missing = sorted({ch for ch in text if ord(ch) not in cmap})
print("output_chars:", len(cmap))
print("missing:", len(missing))
print("missing_sample:", "".join(missing[:80]))
PY
```

Make sure it is not empty:

```bash
python3 - <<'PY'
from fontTools.ttLib import TTFont
font = TTFont("<out.woff2>")
print('glyphs:', len(font.getGlyphOrder()), 'chars:', len(font.getBestCmap() or {}))
PY
```

### 8. CSS example

```css
@font-face {
  font-family: "MyFont";
  src: url("./MyFont.subset.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

Match `font-weight`/`font-style` to the real file. Do not declare a range the file does not cover.

### 9. Useful options

| Option | Effect |
| --- | --- |
| `--layout-features='*'` | Keeps kerning, ligatures and OpenType features. |
| `--layout-features='kern,liga'` | Keeps only some features (smaller, riskier). |
| `--no-hinting` | Drops hinting; smaller size, may hurt small-size rendering. |
| `--desubroutinize` | Sometimes helps with complex CFF/OTF fonts. |
| `--with-zopfli` | Better WOFF compression (slower), not for WOFF2. |
| `--harfbuzz-repacker` | Better GPOS/GSUB repacking for complex fonts (when harfbuzz is available). |

Use aggressive options only after verifying the visual result.

### 10. Common problems

| Symptom | Cause | Fix |
| --- | --- | --- |
| `No module named fontTools` | fontTools not installed. | Install with `python3 -m pip install "fonttools[woff]" brotli`. |
| `brotli` / WOFF2 output fails | Missing compressor. | `python3 -m pip install brotli` or use `--flavor=woff`. |
| Tofu/missing glyph boxes | Glyphs missing. | Widen `--text-file`/`--unicodes`; check NBSP and accents. |
| Font size barely drops | You used `--unicodes="*"` or the text includes almost everything. | Pass a concrete set. |
| Variable font fails | Variable subsetting needs care. | Try `--layout-features='*'` and check axes; otherwise use a static instance. |
| `pyftsubset: command not found` | Not on PATH. | Use `python3 -m fontTools.subset ...` with the same args. |
| Icon font icons missing | Text did not include PUA codepoints. | Extract used codepoints (e.g. `U+E000-F8FF`) or subset by `--glyphs`. |
