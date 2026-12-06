---
name: Inferencia de esquemas desde muestras / JSON Schema from samples
description: ES: Infiere un JSON Schema Draft 2020-12 de una o varias muestras JSON locales con tipos, obligatorios, enums, formatos, conflictos de tipo y descripción bilingüe; permite verificar las muestras con el esquema. Híbrido, sin red. EN: Infer a Draft 2020-12 JSON Schema from one or more local JSON samples with types, required fields, enums, formats, type conflicts and a bilingual description; samples can then be verified against the schema. Hybrid, offline.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `json-toolkit` (JSON Toolkit). / This skill is now part of the unified `json-toolkit` plugin (JSON Toolkit).

# Inferencia de esquemas desde muestras / JSON Schema from samples

## ES

Escribir un JSON Schema a mano a partir de respuestas o archivos de ejemplo es lento y propenso a omitir campos opcionales. Esta skill **observa** entre 1 y 20 muestras JSON locales y construye un esquema Draft 2020-12 con tipos, campos obligatorios calculados, enums, formatos detectados y una lista explícita de conflictos de tipo. El resultado incluye título y descripción bilingües. Todo es local: el worker solo usa `chrome.antigem`, sin red ni librerías.

**Arquitectura:** el agente decide qué muestras usar y qué opciones aplicar; el worker hace la fusión determinista, la inferencia, el diff y la verificación. `schema_infer` nunca escribe sin `output` y `dry_run:false`: primero se revisan `conflicts`, `notes` y el esquema. `schema_verify` es solo lectura y cierra el ciclo muestra → esquema → verificación, junto a `api-contract-checker` y `json-pointer-editor`.

### Cuándo usarla

- Tienes varias respuestas de una API o archivos de configuración y quieres un esquema inicial.
- Necesitas distinguir campos obligatorios de opcionales sin revisar cada archivo a mano.
- Quieres detectar que un campo cambió de tipo entre muestras antes de publicar un contrato.
- Vas a documentar un manifiesto o fixture y quieres un esquema con descripción ES/EN.
- Quieres comprobar que nuevas muestras siguen cumpliendo un esquema ya inferido.

### Tools

| Tool | Qué hace | Escritura |
| --- | --- | --- |
| `schema_infer` | Fusiona muestras y devuelve esquema, conflictos, avisos y diff. | Solo con `output` + `dry_run:false` |
| `schema_verify` | Valida muestras contra un esquema en línea o guardado, con errores por puntero. | No |

### Flujo de trabajo

1. **Reúne muestras.** Rutas `.json` locales (máximo 20). Si un archivo contiene un array de objetos en la raíz, cada objeto cuenta como muestra salvo que pongas `expand_arrays:false`.
2. **Infiere sin escribir.** `schema_infer({paths:[...]})` con `dry_run` por defecto. Revisa:
   - `schema.required`: campos presentes en todas las muestras (`required_mode:'all'`).
   - `conflicts`: campos con tipos incompatibles; el esquema usa una unión de tipos para no perder información.
   - `notes`: campos opcionales y enums inferidos de pocas observaciones.
3. **Ajusta las opciones.** `required_mode:'majority'` si quieres obligatorios presentes en al menos la mitad; `max_enum:0` para no fijar enums; `detect_formats:false` si los formatos detectados son demasiado estrictos; `strict_additional:true` para cerrar objetos.
4. **Escribe si procede.** Añade `output:'~/esquema.json'` y `dry_run:false`. Se crea `<output>.bak` antes de escribir (salvo `backup:false`) y se devuelve el diff.
5. **Verifica.** Usa `schema_verify({schema_path:'~/esquema.json', paths:[...]})` con las mismas muestras y con otras nuevas. Corrige los errores por `pointer` con `json-pointer-editor` si hace falta.

### Ejemplos

```text
// inferir desde dos respuestas, sin escribir
schema_infer({
  paths: ['~/muestras/user-1.json', '~/muestras/user-2.json'],
  title: 'Usuario',
  description_es: 'Esquema de usuario',
  description_en: 'User schema',
  required_mode: 'all'
})

// escribir el esquema y verificar las muestras
schema_infer({paths: ['~/muestras/user-1.json', '~/muestras/user-2.json'],
  output: '~/schemas/user.schema.json', dry_run: false})
schema_verify({schema_path: '~/schemas/user.schema.json',
  paths: ['~/muestras/user-1.json', '~/muestras/user-3.json']})
```

### Reglas

- Las muestras se **fusionan**, no se elige una: un campo ausente en alguna muestra se marca como opcional en `notes` y no entra en `required` con `required_mode:'all'`.
- Los tipos se cuentan por observación: `integer` + `number` se colapsan a `number`; si hay tipos distintos (por ejemplo `string` e `integer`) se emite `type` como array y un aviso en `conflicts`. `null` se añade como tipo cuando aparece.
- Los enums solo se infieren para valores primitivos con hasta `max_enum` valores distintos (10 por defecto, 0 desactiva). Si hay menos de 5 observaciones, se avisa de que el enum es frágil.
- Los formatos detectados son `date-time`, `date`, `email`, `uri`, `uuid` e `ipv4`, y solo se aplican si **todas** las cadenas del campo coinciden. `detect_formats:false` los desactiva.
- No se infieren `minimum`, `maximum`, `minLength`, `maxLength` ni `pattern`: con pocas muestras serían reglas falsas. `schema_verify` sí respeta `minItems`/`maxItems` si los pones a mano.
- `additionalProperties` queda sin especificar (permisivo) salvo `strict_additional:true`. Un esquema inferido es un punto de partida, no una garantía.
- Los resúmenes solo incluyen tipos y conteos; aun así, no pongas secretos en `title`, `description_es` ni `description_en`.
- Rutas: `~/`, `/sdcard/` o `/data/`, sin `..`, extensión `.json`; archivos de hasta 4 MiB; máximo 20 muestras y 50 errores por verificación.
- Todo ocurre en el dispositivo: sin pegar JSON en webs, sin API keys y sin servicios remotos.

Lee `inferencia.md` para el algoritmo de fusión, ejemplos de esquemas con conflictos y opcionalidad, el subconjunto que entiende `schema_verify` y mensajes de error.

## EN

Writing a JSON Schema by hand from responses or sample files is slow and tends to miss optional fields. This skill **observes** 1 to 20 local JSON samples and builds a Draft 2020-12 schema with types, computed required fields, enums, detected formats and an explicit list of type conflicts. The result includes a bilingual title and description. Everything is local: the worker only uses `chrome.antigem`, with no network or libraries.

**Architecture:** the agent chooses the samples and options; the worker does deterministic merging, inference, diffing and verification. `schema_infer` never writes without `output` and `dry_run:false`: review `conflicts`, `notes` and the schema first. `schema_verify` is read-only and closes the cycle sample → schema → verification, alongside `api-contract-checker` and `json-pointer-editor`.

### When to use it

- You have several API responses or config files and want an initial schema.
- You need to distinguish required from optional fields without checking each file by hand.
- You want to detect that a field changed type between samples before publishing a contract.
- You are documenting a manifest or fixture and want a schema with an ES/EN description.
- You want to check that new samples still satisfy an inferred schema.

### Tools

| Tool | What it does | Writes |
| --- | --- | --- |
| `schema_infer` | Merges samples and returns schema, conflicts, notes and diff. | Only with `output` + `dry_run:false` |
| `schema_verify` | Validates samples against an inline or saved schema, with pointer errors. | No |

### Workflow

1. **Collect samples.** Local `.json` paths (maximum 20). If a file contains a root array of objects, each object counts as a sample unless `expand_arrays:false`.
2. **Infer without writing.** `schema_infer({paths:[...]})` with the default `dry_run`. Review:
   - `schema.required`: fields present in every sample (`required_mode:'all'`).
   - `conflicts`: fields with incompatible types; the schema uses a type union so no information is lost.
   - `notes`: optional fields and enums inferred from few observations.
3. **Tune options.** `required_mode:'majority'` for fields present in at least half; `max_enum:0` to avoid fixed enums; `detect_formats:false` when detected formats are too strict; `strict_additional:true` to close objects.
4. **Write if appropriate.** Add `output:'~/schema.json'` and `dry_run:false`. A `<output>.bak` is created before writing (unless `backup:false`) and the diff is returned.
5. **Verify.** Use `schema_verify({schema_path:'~/schema.json', paths:[...]})` with the same samples and with new ones. Fix pointer errors with `json-pointer-editor` if needed.

### Examples

```text
// infer from two responses, without writing
schema_infer({
  paths: ['~/samples/user-1.json', '~/samples/user-2.json'],
  title: 'User',
  description_es: 'Esquema de usuario',
  description_en: 'User schema',
  required_mode: 'all'
})

// write the schema and verify the samples
schema_infer({paths: ['~/samples/user-1.json', '~/samples/user-2.json'],
  output: '~/schemas/user.schema.json', dry_run: false})
schema_verify({schema_path: '~/schemas/user.schema.json',
  paths: ['~/samples/user-1.json', '~/samples/user-3.json']})
```

### Rules

- Samples are **merged**, not chosen: a field missing from one sample is marked optional in `notes` and is not in `required` with `required_mode:'all'`.
- Types are counted per observation: `integer` + `number` collapse to `number`; different types (for example `string` and `integer`) produce a `type` array and a warning in `conflicts`. `null` is added as a type whenever it appears.
- Enums are inferred only for primitive values with up to `max_enum` distinct values (10 by default, 0 disables). With fewer than 5 observations, the note warns that the enum is fragile.
- Detected formats are `date-time`, `date`, `email`, `uri`, `uuid` and `ipv4`, and are applied only when **all** strings in the field match. `detect_formats:false` disables them.
- No `minimum`, `maximum`, `minLength`, `maxLength` or `pattern` are inferred: with few samples they would be false rules. `schema_verify` does honour `minItems`/`maxItems` if you add them manually.
- `additionalProperties` is left unspecified (permissive) unless `strict_additional:true`. An inferred schema is a starting point, not a guarantee.
- Summaries contain only types and counts; still, do not put secrets in `title`, `description_es` or `description_en`.
- Paths: `~/`, `/sdcard/` or `/data/`, no `..`, `.json` extension; files up to 4 MiB; maximum 20 samples and 50 verification errors.
- Everything happens on the device: no pasting JSON into websites, no API keys and no remote services.

Read `inferencia.md` for the merge algorithm, schema examples with conflicts and optional fields, the subset `schema_verify` understands and error messages.
