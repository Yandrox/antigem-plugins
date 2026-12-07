# Snippet Forge

- **ID / ID:** `snippet-forge`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (6 tools)
- **Path / Ruta:** `snippet-forge/`

## Description / Descripción

- **ES:** Biblioteca offline de snippets con variables {{nombre:valor}}, etiquetas por lenguaje, búsqueda y renderizado determinista; exporta a Markdown. Híbrido y sin red.
- **EN:** Offline snippet library with {{name:default}} variables, language tags, search and deterministic rendering; exports to Markdown. Hybrid and offline.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `snippet_save` | ES: Crea o actualiza un snippet con cuerpo {{variable:valor}}, lenguaje y etiquetas en la biblioteca JSON local; previsualiza por defecto. EN: Create or update a snippet with {{name:default}} variables, language and tags in the local JSON library; previews by default. |
| `snippet_get` | ES: Devuelve un snippet completo por id, con cuerpo y variables detectadas. EN: Return a full snippet by id, including body and detected variables. |
| `snippet_search` | ES: Busca snippets por texto, lenguaje o etiqueta y devuelve resúmenes con sus variables. EN: Search snippets by text, language or tag and return summaries with their variables. |
| `snippet_render` | ES: Sustituye {{nombre}} y {{nombre:valor}} por los valores dados; avisa de variables sin valor y puede escribir el resultado en un archivo. EN: Replace {{name}} and {{name:default}} with given values, warn about missing variables and optionally write the result to a file. |
| `snippet_delete` | ES: Elimina un snippet por id de la biblioteca local, con copia .bak y previsualización por defecto. EN: Delete a snippet by id from the local library, with a .bak copy and preview by default. |
| `snippet_export` | ES: Exporta la biblioteca (o un lenguaje) a Markdown con bloques de código y variables; previsualiza por defecto. EN: Export the library (or one language) to Markdown with code blocks and variables; previews by default. |

## Skills

- `skills/snippet-forge.md`
- `skills/snippet-forge/formato.md`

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
