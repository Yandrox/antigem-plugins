---
name: Forja de fixtures de prueba / Test fixture forge
description: ES: Genera datos de prueba reproducibles con una semilla (JSON, CSV o SQL), con tipos, rangos, relaciones y casos límite; guarda la semilla y la huella SHA-256 en una receta para regenerar y verificar el fixture exacto. Híbrido, offline y sin red. EN: Generate reproducible test data from a seed (JSON, CSV or SQL) with types, ranges, relations and edge cases; stores the seed and SHA-256 fingerprint in a recipe to regenerate and verify the exact fixture. Hybrid, offline and no network.
---

# Forja de fixtures de prueba / Test fixture forge

## ES

Los ejemplos para pruebas escritos a mano cambian entre ejecuciones y no se pueden reproducir. Esta skill convierte una **especificación de campos** en datos deterministas: la misma semilla y el mismo spec producen siempre las mismas filas, en JSON, CSV o sentencias SQL. Junto al archivo se guarda una **receta** `.fixture.json` con la semilla, el spec y la huella SHA-256, para poder regenerarlo y verificarlo después. Todo es local: el worker usa solo `chrome.antigem` para leer y escribir archivos, sin red ni librerías externas.

**Arquitectura:** el agente decide qué tool llamar y el worker hace el trabajo determinista (PRNG con semilla, generación por tipo, serialización, huella y verificación). Las tools que escriben usan `dry_run:true` por defecto: primero se revisa la vista previa y solo se escribe con `dry_run:false`. Cada escritura crea un respaldo `.bak`.

### Cuándo usarla

- Crear datos para tests unitarios o de integración sin depender de `Math.random()` ni de fechas actuales.
- Generar un CSV con casos límite (mínimos, máximos, nulos, primeros valores de un enum).
- Preparar sentencias `INSERT` reproducibles para una base SQLite local.
- Regenerar exactamente el mismo fixture semanas después a partir de la semilla guardada.
- Verificar que un fixture no cambió antes de ejecutar una suite de pruebas.

### Flujo de trabajo

1. **Define el spec.** Una lista de campos con `name` y `type`, y los parámetros que hagan falta (`min`, `max`, `values`, `nullable`, `unique`, `length`, `prefix`, `precision`, `domains`).
2. **Previsualiza.** `fixture_generate({seed, format, fields, count, edge_cases:true})` con `dry_run` por defecto. Revisa `preview`, `edgeCases`, `warnings` y `fingerprint`.
3. **Comprueba la reproducibilidad.** Repite la misma llamada: el `fingerprint` debe ser idéntico. Cambia la semilla solo si quieres un dataset nuevo.
4. **Escribe.** Añade `output` y `dry_run:false`. El worker escribe el archivo y `<output>.fixture.json` con semilla, spec, huella y número de filas.
5. **Verifica más tarde.** `fixture_verify({recipe})` regenera los datos con la semilla guardada y compara huella y contenido del archivo. Hazlo antes de fiarte del fixture.

### Reglas

- La semilla puede ser texto o número; se normaliza a texto. Si no la das, se usa `test-fixture-forge`, así que **guárdala siempre** en la receta.
- El PRNG es mulberry32 con la semilla convertida a FNV-1a: determinista en cualquier ejecución, sin `Date.now()` en los datos.
- Tipos disponibles: `int`, `float`, `string`, `bool`, `date`, `enum`, `email`, `uuid`, `null`. Máximo 30 campos y 1000 filas; salida máxima de 2 MiB.
- `relations` copia valores de una columna ya generada (`from`) o de una lista fija (`pool`). La columna de origen debe declararse antes.
- `edge_cases:true` reserva las primeras filas para mínimos, máximos, nulos (si `nullable`) y el primer valor de enums/strings. Se listan en `edgeCases` con fila, campo y motivo.
- Un campo `unique` añade un sufijo numérico a strings/emails repetidos; con números y rango agotado falla con un aviso claro.
- Las rutas `output` y `recipe` deben empezar por `~/`, `/sdcard/` o `/data/`, no contener `..` y terminar en `.json`, `.csv` o `.sql` (la receta siempre `.fixture.json`).
- No pongas secretos ni datos personales reales en el spec: los fixtures y las recetas son archivos locales legibles. Usa dominios `example.test`.
- El `createdAt` de la receta es metadato y **no entra** en la huella: regenerate el mismo dato da la misma huella aunque cambie la fecha.

Lee `formatos.md` para el esquema completo de campos, ejemplos de los tres formatos, la receta `.fixture.json` y los límites exactos.

## EN

Hand-written sample data changes between runs and cannot be reproduced. This skill turns a **field spec** into deterministic data: the same seed and spec always produce the same rows, as JSON, CSV or SQL `INSERT` statements. A **recipe** `.fixture.json` is stored next to the file with the seed, spec and SHA-256 fingerprint, so the fixture can be regenerated and verified later. Everything is local: the worker only uses `chrome.antigem` to read and write files, with no network or external libraries.

**Architecture:** the agent decides which tool to call; the worker does the deterministic work (seeded PRNG, typed generation, serialization, fingerprinting and verification). Writing tools default to `dry_run:true`: review the preview first and pass `dry_run:false` only when ready to write. Every write creates a `.bak` backup.

### When to use it

- Create data for unit or integration tests without relying on `Math.random()` or current dates.
- Generate a CSV with edge cases (minima, maxima, nulls, first enum values).
- Prepare reproducible `INSERT` statements for a local SQLite database.
- Regenerate exactly the same fixture weeks later from the saved seed.
- Verify a fixture has not changed before running a test suite.

### Workflow

1. **Define the spec.** A list of fields with `name` and `type`, plus whatever parameters are needed (`min`, `max`, `values`, `nullable`, `unique`, `length`, `prefix`, `precision`, `domains`).
2. **Preview.** `fixture_generate({seed, format, fields, count, edge_cases:true})` with the default `dry_run`. Review `preview`, `edgeCases`, `warnings` and `fingerprint`.
3. **Check reproducibility.** Repeat the same call: the `fingerprint` must be identical. Change the seed only if you want a new dataset.
4. **Write.** Add `output` and `dry_run:false`. The worker writes the file and `<output>.fixture.json` with seed, spec, fingerprint and row count.
5. **Verify later.** `fixture_verify({recipe})` regenerates the data from the saved seed and compares the fingerprint and file contents. Do this before trusting the fixture.

### Rules

- The seed may be text or a number; it is normalised to text. If omitted, `test-fixture-forge` is used, so **always save it** in the recipe.
- The PRNG is mulberry32 with an FNV-1a seed: deterministic on every run, with no `Date.now()` in the data.
- Available types: `int`, `float`, `string`, `bool`, `date`, `enum`, `email`, `uuid`, `null`. Up to 30 fields and 1000 rows; 2 MiB maximum output.
- `relations` copies values from an already generated column (`from`) or a fixed list (`pool`). The source column must be declared first.
- `edge_cases:true` reserves the first rows for minima, maxima, nulls (when `nullable`) and the first enum/string value. They are listed in `edgeCases` with row, field and reason.
- A `unique` field appends a numeric suffix to repeated strings/emails; with numbers and an exhausted range it fails with a clear error.
- `output` and `recipe` paths must start with `~/`, `/sdcard/` or `/data/`, contain no `..` and end in `.json`, `.csv` or `.sql` (the recipe always `.fixture.json`).
- Do not put secrets or real personal data in the spec: fixtures and recipes are readable local files. Use `example.test` domains.
- The recipe's `createdAt` is metadata and is **not** part of the fingerprint: regenerating gives the same fingerprint even when the date changes.

Read `formatos.md` for the full field schema, examples of the three formats, the `.fixture.json` recipe and exact limits.
