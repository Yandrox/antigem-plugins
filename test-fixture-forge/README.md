# Test Fixture Forge

- **ID / ID:** `test-fixture-forge`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** MCP (2 tools)
- **Path / Ruta:** `test-fixture-forge/`

## Description / Descripción

- **ES:** Genera datos de prueba deterministas con una semilla: JSON, CSV o SQL, con tipos, rangos, relaciones y casos límite; guarda la semilla y la huella junto al resultado para regenerarlo exactamente y verificarlo. Híbrido y sin red.
- **EN:** Generate deterministic test data from a seed: JSON, CSV or SQL, with types, ranges, relations and edge cases; stores the seed and fingerprint next to the result so it can be regenerated exactly and verified. Hybrid and offline.

## Permissions / Permisos

- Permissions / Permisos: antigemFiles

## MCP Tools / Tools MCP

| Tool | Description |
|------|-------------|
| `fixture_generate` | ES: Genera filas deterministas con una semilla y un spec de campos (tipos, rangos, relaciones, casos límite); devuelve vista previa, huella SHA-256 y contenido, y opcionalmente escribe el archivo y una receta .fixture.json con la semilla. Por defecto solo previsualiza. / EN: Generate deterministic rows from a seed and a field spec (types, ranges, relations, edge cases); returns preview, SHA-256 fingerprint and content, and optionally writes the file plus a .fixture.json recipe with the seed. Previews by default. |
| `fixture_verify` | ES: Lee una receta .fixture.json, regenera los datos con la misma semilla y comprueba la huella y el archivo; solo lectura. EN: Read a .fixture.json recipe, regenerate the data with the same seed and check the fingerprint and file; read-only. |

## Skills

- `skills/test-fixture-forge.md`
- `skills/test-fixture-forge/formatos.md`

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
