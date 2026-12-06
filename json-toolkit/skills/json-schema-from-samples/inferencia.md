# Detalles de inferencia / Inference details

## ES

### Algoritmo

1. **Lectura.** Cada ruta se lee y se parsea como JSON (máximo 4 MiB, máximo 20 rutas). Si el documento raíz es un array de objetos y `expand_arrays` no es `false`, cada elemento cuenta como una muestra; un array de primitivos cuenta como una sola muestra.
2. **Observación.** Para cada valor se registra: tipos vistos, si aparece `null`, número de objetos observados, presencia de cada clave, elementos de arrays, valores primitivos distintos y formatos de cadena. Los objetos anidados y los `items` de arrays se observan recursivamente con el mismo árbol.
3. **Fusión.** Todas las muestras alimentan el mismo árbol: no se elige una como base. Un campo que falta en una muestra reduce su contador de presencia, pero su tipo y sus valores se conservan.
4. **Esquema.** Se recorre el árbol y se emite `type`, `description`, `properties`, `required`, `items`, `enum` y `format`. El orden de claves es determinista y la serialización usa 2 espacios y salto final.
5. **Verificación.** `schema_verify` valida muestras contra un esquema usando un subconjunto acotado de JSON Schema; devuelve errores con puntero y un máximo de 50.

### Reglas de tipos

| Observaciones | `type` resultante | Aviso |
| --- | --- | --- |
| Solo `5` | `"integer"` | — |
| `5` y `5.5` | `"number"` | — |
| `"5"` y `5` | `["string", "integer"]` | `conflicts` en el puntero |
| `null` y `"activo"` | `["string", "null"]` | — |
| Solo `null` | `"null"` | — |
| Sin elementos en un array | `{"type":"array","items":{}}` | — |

`integer` + `number` se colapsan a `number` porque todo entero es un número JSON. Un conflicto entre tipos distintos se mantiene como unión y se reporta en `conflicts` con mensaje bilingüe; la descripción del campo también lo menciona.

### Ejemplo de fusión

Muestra A:

```json
{"id": 1, "name": "Ana", "email": "ana@example.test", "tags": ["local"]}
```

Muestra B:

```json
{"id": "2", "name": "Beto", "active": true, "tags": ["local", "offline"]}
```

Llamada:

```text
schema_infer({paths: ['~/a.json', '~/b.json'], title: 'Usuario'})
```

Extracto del resultado:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Usuario",
  "description": "ES: Inferido de 2 muestra(s) local(es), sin red. / EN: Inferred from 2 local sample(s), no network.",
  "type": "object",
  "properties": {
    "id": {"type": ["integer", "string"], "description": "ES: Observaciones: 2. Tipos: integer, string. Conflicto de tipos detectado. / EN: Observations: 2. Types: integer, string. Type conflict detected."},
    "name": {"type": "string", "description": "ES: Observaciones: 2. Tipos: string. / EN: Observations: 2. Types: string."},
    "email": {"type": "string", "format": "email", "description": "..."},
    "active": {"type": "boolean", "description": "..."},
    "tags": {"type": "array", "items": {"type": "string", "enum": ["local", "offline"]}, "description": "..."}
  },
  "required": ["id", "name", "tags"]
}
```

`id` queda como unión y aparece en `conflicts`. `email` y `active` están en `notes` como opcionales (presentes en 1 de 2 objetos) y no en `required`. `tags` está en todas las muestras y su `items` fusiona los dos arrays.

### Formatos detectados

| Formato | Condición |
| --- | --- |
| `date-time` | `YYYY-MM-DDTHH:MM:SS` con zona `Z` o `±HH:MM` |
| `date` | `YYYY-MM-DD` |
| `email` | `algo@dominio.tld` sin espacios |
| `uri` | `http://` o `https://` sin espacios |
| `uuid` | 8-4-4-4-12 hexadecimal |
| `ipv4` | 4 octetos decimales de 0 a 255 |

Un `format` solo se emite si **todas** las cadenas observadas en ese campo coinciden con el mismo formato. Si hay mezcla (por ejemplo una fecha y un texto libre), no se aplica ninguno.

### Enums

Se infiere `enum` cuando el campo es primitivo, tiene al menos un valor y como máximo `max_enum` valores distintos (10 por defecto; `max_enum:0` lo desactiva). Los booleanos con un solo valor también generan enum; por eso conviene ampliar muestras antes de fijarlo. Si el número de observaciones primitivas es menor que 5, se añade una nota de aviso.

### Subconjunto de `schema_verify`

| Palabra clave | Comportamiento |
| --- | --- |
| `type` | Acepta string o array de tipos; `integer` satisface `number`. |
| `enum` | Comparación profunda; el orden de claves de objetos no importa. |
| `format` | Aplica los seis formatos de la tabla anterior a cadenas. |
| `required` | Claves obligatorias en objetos. |
| `properties` | Valida solo las claves presentes que estén declaradas. |
| `items` | Valida cada elemento de un array con el mismo esquema. |
| `additionalProperties:false` | Marca claves no declaradas como error. |
| `minItems` / `maxItems` | Comprueba longitud de arrays. |

No se admiten `allOf`, `anyOf`, `oneOf`, `$ref`, `pattern`, `minimum`, `maximum`, `minLength` ni `maxLength`: se ignoran. Es un verificador deliberadamente pequeño y offline, no un validador completo.

### Mensajes de error frecuentes

| Mensaje (ES / EN) | Causa | Solución |
| --- | --- | --- |
| `Falta la lista de muestras...` | `paths` vacío o ausente. | Pasa al menos una ruta `.json`. |
| `Máximo 20 muestras por llamada` | Demasiadas rutas. | Reduce muestras o agrupa en un array raíz. |
| `JSON no válido en...` | Una muestra no parsea. | Corrígela antes de inferir. |
| `El archivo supera el límite de 4 MiB` | Muestra demasiado grande. | Recorta la muestra. |
| `required_mode debe ser all, majority o none` | Valor no admitido. | Usa uno de los tres. |
| `Falta schema o schema_path` | Verificación sin esquema. | Pasa `schema` o `schema_path`. |

### Límites

- 20 muestras por llamada, 4 MiB por archivo, 64 KiB de vista previa, 30 enums distintos como máximo y 50 errores de verificación.
- Solo rutas `~/`, `/sdcard/` o `/data/`, sin `..`, con extensión `.json`.
- `dry_run` es `true` por defecto; sin `output` no se escribe nada aunque pases `dry_run:false`.
- El backup `.bak` se crea sobre `output`, nunca sobre las muestras.

## EN

### Algorithm

1. **Read.** Each path is read and parsed as JSON (4 MiB maximum, 20 paths maximum). If the root document is an array of objects and `expand_arrays` is not `false`, each element counts as a sample; an array of primitives counts as a single sample.
2. **Observe.** For every value the worker records: observed types, whether `null` appears, number of observed objects, presence of each key, array elements, distinct primitive values and string formats. Nested objects and array `items` are observed recursively with the same tree.
3. **Merge.** All samples feed the same tree: no sample is chosen as the base. A field missing from one sample lowers its presence count, but its type and values are kept.
4. **Schema.** The tree is walked to emit `type`, `description`, `properties`, `required`, `items`, `enum` and `format`. Key order is deterministic and serialization uses 2 spaces and a trailing newline.
5. **Verify.** `schema_verify` validates samples against a bounded subset of JSON Schema, returning pointer errors with a 50-error cap.

### Type rules

| Observations | Resulting `type` | Warning |
| --- | --- | --- |
| `5` only | `"integer"` | — |
| `5` and `5.5` | `"number"` | — |
| `"5"` and `5` | `["string", "integer"]` | `conflicts` at the pointer |
| `null` and `"active"` | `["string", "null"]` | — |
| `null` only | `"null"` | — |
| Empty array | `{"type":"array","items":{}}` | — |

`integer` + `number` collapse to `number` because every integer is a JSON number. A conflict between different types is kept as a union and reported in `conflicts` with a bilingual message; the field description mentions it too.

### Merge example

Sample A:

```json
{"id": 1, "name": "Ana", "email": "ana@example.test", "tags": ["local"]}
```

Sample B:

```json
{"id": "2", "name": "Beto", "active": true, "tags": ["local", "offline"]}
```

Call:

```text
schema_infer({paths: ['~/a.json', '~/b.json'], title: 'User'})
```

Result excerpt:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "User",
  "description": "ES: Inferido de 2 muestra(s) local(es), sin red. / EN: Inferred from 2 local sample(s), no network.",
  "type": "object",
  "properties": {
    "id": {"type": ["integer", "string"], "description": "ES: Observaciones: 2. Tipos: integer, string. Conflicto de tipos detectado. / EN: Observations: 2. Types: integer, string. Type conflict detected."},
    "name": {"type": "string", "description": "ES: Observaciones: 2. Tipos: string. / EN: Observations: 2. Types: string."},
    "email": {"type": "string", "format": "email", "description": "..."},
    "active": {"type": "boolean", "description": "..."},
    "tags": {"type": "array", "items": {"type": "string", "enum": ["local", "offline"]}, "description": "..."}
  },
  "required": ["id", "name", "tags"]
}
```

`id` stays as a union and appears in `conflicts`. `email` and `active` are in `notes` as optional (present in 1 of 2 objects) and not in `required`. `tags` is in every sample and its `items` merges both arrays.

### Detected formats

| Format | Condition |
| --- | --- |
| `date-time` | `YYYY-MM-DDTHH:MM:SS` with `Z` or `±HH:MM` zone |
| `date` | `YYYY-MM-DD` |
| `email` | `something@domain.tld` with no spaces |
| `uri` | `http://` or `https://` with no spaces |
| `uuid` | 8-4-4-4-12 hexadecimal |
| `ipv4` | 4 decimal octets from 0 to 255 |

A `format` is emitted only when **all** strings observed in that field match the same format. Mixed values (for example a date and free text) produce no format.

### Enums

An `enum` is inferred when the field is primitive, has at least one value and at most `max_enum` distinct values (10 by default; `max_enum:0` disables it). Booleans with a single value also produce an enum, which is why you should add samples before relying on it. When there are fewer than 5 primitive observations, a warning note is added.

### `schema_verify` subset

| Keyword | Behaviour |
| --- | --- |
| `type` | Accepts a string or array of types; `integer` satisfies `number`. |
| `enum` | Deep comparison; object key order does not matter. |
| `format` | Applies the six formats above to strings. |
| `required` | Required keys in objects. |
| `properties` | Validates only present declared keys. |
| `items` | Validates every array element with the same schema. |
| `additionalProperties:false` | Flags undeclared keys as errors. |
| `minItems` / `maxItems` | Checks array length. |

`allOf`, `anyOf`, `oneOf`, `$ref`, `pattern`, `minimum`, `maximum`, `minLength` and `maxLength` are not supported and are ignored. This is a deliberately small offline verifier, not a full validator.

### Common errors

| Message (ES / EN) | Cause | Fix |
| --- | --- | --- |
| `Falta la lista de muestras...` | Empty or missing `paths`. | Provide at least one `.json` path. |
| `Máximo 20 muestras por llamada` | Too many paths. | Reduce samples or group them in a root array. |
| `JSON no válido en...` | A sample does not parse. | Fix it before inferring. |
| `El archivo supera el límite de 4 MiB` | Sample too large. | Trim the sample. |
| `required_mode debe ser all, majority o none` | Unsupported value. | Use one of the three. |
| `Falta schema o schema_path` | Verification without schema. | Pass `schema` or `schema_path`. |

### Limits

- 20 samples per call, 4 MiB per file, 64 KiB preview, 30 distinct enums and 50 verification errors.
- Only `~/`, `/sdcard/` or `/data/` paths, no `..`, `.json` extension.
- `dry_run` is `true` by default; without `output` nothing is written even if you pass `dry_run:false`.
- The `.bak` backup is created on `output`, never on the samples.
