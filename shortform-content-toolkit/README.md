# Shortform Content Toolkit

- **ID / ID:** `shortform-content-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (6 tools)
- **Path / Ruta:** `shortform-content-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado para contenido short-form: genera/alinea/estiliza subtítulos (SRT/VTT) y analiza/varía guiones virales con hooks, ritmo y CTA.
- **EN:** Unified offline short-form content toolkit: generate/align/style subtitles (SRT/VTT) and analyze/vary viral scripts with hooks, pacing and CTA.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles, storage

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `subs_from_script` | ES: Convierte un guion con o sin marcas de tiempo en cues SRT/VTT; puede usar la duración real de un vídeo local. EN: Convert a script with or without timestamps into SRT/VTT cues; can use the real duration of a local video. |
| `subs_align` | ES: Ajusta cues existentes a la duración real de un vídeo, aplicando escalado o desplazamiento, y devuelve SRT/VTT corregidos. EN: Adjust existing cues to a video's real duration by scaling or shifting, and return corrected SRT/VTT. |
| `subs_style` | ES: Genera estilos CSS y WebVTT para subtítulos en Shorts, Reels, TikTok o YouTube, sin fuentes remotas. EN: Generate CSS and WebVTT styles for captions in Shorts, Reels, TikTok or YouTube, with no remote fonts. |
| `viral_analyze` | ES: Analiza un guion corto y puntúa gancho, densidad de cortes, ritmo, estructura de 3 actos y CTA. EN: Analyse a short script and score hook, cut density, pace, three-act structure and CTA. |
| `viral_variants` | ES: Genera títulos, ganchos alternativos y hashtags a partir de un guion o tema, sin red. EN: Generate titles, alternative hooks and hashtags from a script or topic, offline. |
| `viral_report` | ES: Combina análisis y variantes en un informe Markdown bilingüe; puede guardarse en disco. EN: Combine analysis and variants into a bilingual Markdown report; can be saved to disk. |

## Skills

- `skills/guion-viral.md`
- `skills/guion-viral/metricas.md`
- `skills/guion-viral/variantes.md`
- `skills/shortform-content-toolkit.md`
- `skills/subtitulado-rapido.md`
- `skills/subtitulado-rapido/estilos.md`
- `skills/subtitulado-rapido/formatos.md`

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
