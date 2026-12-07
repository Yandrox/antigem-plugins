# Quality Toolkit

- **ID / ID:** `quality-toolkit`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (6 tools)
- **Path / Ruta:** `quality-toolkit/`

## Description / Descripción

- **ES:** Kit offline unificado de calidad para plugins/MCP de AntiGem: valida/repara repos (manifest/skills/índice/README), reporta solapamientos para unificación (sin fusionar/borrar), diagnostica salud MCP local y lint de skills; incluye guías de upgrade y diseño de schemas.
- **EN:** Unified offline quality toolkit for AntiGem plugins/MCP: validate/repair repos (manifest/skills/index/README), report overlaps for unification (no merge/delete), diagnose local MCP health and lint skills; includes upgrade and schema-design guides.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `doctor_validate` | ES: Valida manifiestos, skills, índice, enlaces y límites de tamaño de un repositorio de plugins. EN: Validate manifests, skills, index, links and size limits of a plugin repository. |
| `doctor_fix_index` | ES: Regenera antigem-plugins.json desde los manifest.json del repo; por defecto solo previsualiza. EN: Rebuild antigem-plugins.json from the repository manifests; preview by default. |
| `doctor_unification_report` | ES: Detecta plugins con posible solapamiento (por nombre, tools, permisos, keywords) y sugiere grupos de unificación sin fusionar ni borrar nada. EN: Detect plugins with possible overlap (by name, tools, permissions, keywords) and suggest unification groups without merging or deleting anything. |
| `doctor_generate_readme` | ES: Genera el README raíz en inglés y una copia en español en docs/README.es.md, cada uno con una sola tabla y badges SVG locales, desde el índice o los manifiestos. EN: Generate the English root README and a Spanish copy at docs/README.es.md, each with a single plugin table and local SVG badges, from the index or the manifests. |
| `mcp_health` | ES: Diagnostica la salud del ecosistema MCP de AntiGem leyendo solo archivos locales: plugins instalados en ~/extensions, borradores en ~/extension-projects y dumps de storage en ~/browser-extensions/.antigem-state. Cuenta tools y skills, detecta duplicados (informativos, porque están scoped por ID), compara versiones instaladas vs borrador, mide el tamaño de storage e integra observaciones que el agente haya recogido con webview_extension_list / webview_extension_logs (servidores declinados, no disponibles o lentos). Devuelve puntuación, hallazgos con severidad, recomendaciones e informe Markdown. NUNCA escribe ni llama a la red. EN: Diagnose AntiGem MCP ecosystem health from local files only: installed plugins in ~/extensions, drafts in ~/extension-projects and storage dumps in ~/browser-extensions/.antigem-state. Count tools and skills, flag duplicates (informational: they are scoped per ID), compare installed vs draft versions, measure storage size and merge observations the agent collected with webview_extension_list / webview_extension_logs (declined, unreachable or slow servers). Returns a score, severity-tagged findings, recommendations and a Markdown report. NEVER writes or uses the network. |
| `lint_skills` | ES: Analiza el contenido de las skills Markdown de un repo o carpeta: frontmatter name/description, secciones bilingües ES/EN, referencias a archivos de detalle (get_skill_file), enlaces locales rotos, longitud y patrones sospechosos de inyección de prompt. Devuelve hallazgos con ruta:línea, severidad y propuesta de corrección, e informe Markdown. NUNCA modifica archivos. EN: Analyse the content of Markdown skills in a repo or folder: name/description frontmatter, bilingual ES/EN sections, detail-file references (get_skill_file), broken local links, length and suspicious prompt-injection patterns. Returns findings with file:line, severity and a proposed fix, plus a Markdown report. NEVER modifies files. |

## Skills

- `skills/mcp-health-check.md`
- `skills/mcp-health-check/acciones.md`
- `skills/mcp-health-check/recoleccion.md`
- `skills/mcp-schemas.md`
- `skills/mcp-schemas/anti-patrones.md`
- `skills/mcp-schemas/checklist.md`
- `skills/mcp-schemas/ejemplos.md`
- `skills/plugin-upgrade-advisor.md`
- `skills/publicar-plugin.md`
- `skills/publicar-plugin/checklist.md`
- `skills/publicar-plugin/reglas-validacion.md`
- `skills/quality-toolkit.md`
- `skills/skill-linter.md`
- `skills/skill-linter/frontmatter.md`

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
