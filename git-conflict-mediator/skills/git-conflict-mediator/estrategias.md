# Estrategias de resolución / Resolution strategies

## ES

Las estrategias son **propuestas**, no decisiones: muéstralas al usuario, espera su elección y aplica solo lo acordado. Todos los comandos son de solo lectura salvo los que estén marcados como "tras confirmación". Si una herramienta no está instalada o no funciona offline, dilo y no la instales solo para resolver.

### Inspección sin destruir nada

```bash
git status --short --branch          # operación en curso y archivos
git diff --name-only --diff-filter=U # solo archivos sin fusionar
git ls-files -u <archivo>            # modos 1=base, 2=ours, 3=theirs
git show :2:<archivo>                # versión "ours" (solo lectura)
git show :3:<archivo>                # versión "theirs" (solo lectura)
```

Los números de fase explican por qué un archivo borrado no tiene marcadores: falta una de las versiones. Usa `git show :1:` (base) para entender qué había antes.

### Código

**Caso aditivo:** ambos lados añadieron funciones distintas. Conserva las dos y elimina solo los marcadores.

```text
<<<<<<< HEAD
function parseDate(value) { ... }
=======
function formatDate(value) { ... }
>>>>>>> feature
```

```js
function parseDate(value) { ... }
function formatDate(value) { ... }
```

**Caso excluyente:** ambos cambiaron la misma regla. No promedies: pregunta qué comportamiento se quiere y documenta el criterio. Si ambas reglas son necesarias en contextos distintos, extrae una función con parámetro en vez de elegir:

```js
// tras decidir con el usuario
function retryDelayMs(attempt, { jitter = false } = {}) {
  const base = 250 * attempt;
  return jitter ? base + Math.floor(Math.random() * 50) : base;
}
```

Riesgos a vigilar:
- **Orden de `await` y efectos secundarios:** al combinar bloques, mantén el orden de evaluación original.
- **Imports:** si conservas código de ambos lados, fusiona imports sin duplicarlos.
- **Null-safety / tipos:** no mezcles una rama con `?.` y otra con comprobación estricta sin revisar casos `null`/`undefined`.
- **Tests:** si la lógica cambió, pide una prueba de caracterización antes de dar por buena la fusión.

Verificación: `grep` de marcadores → `git diff --check` → tests del proyecto (`npm test`, `./gradlew test --offline`, `python -m pytest -q`, `flutter test`, según aplique).

### JSON / YAML / TOML

**No elijas un archivo completo.** Compara claves: normalmente un lado añadió claves y el otro cambió valores; la resolución correcta suele ser la unión de claves con el valor acordado para las solapadas.

```text
// antes del conflicto: cada lado tenía una parte de la configuración
{
  "timeoutMs": 5000,
  "retries": 2
}
```

Pasos:
1. Parsea ambas versiones por separado para detectar sintaxis rota:
   ```bash
   git show :2:config.json | python3 -m json.tool >/dev/null
   git show :3:config.json | python3 -m json.tool >/dev/null
   ```
2. Lista claves de cada una y compara (solo lectura):
   ```bash
   python3 -c 'import json,sys; d=json.load(sys.stdin); print(sorted(d))' < <(git show :2:config.json)
   python3 -c 'import json,sys; d=json.load(sys.stdin); print(sorted(d))' < <(git show :3:config.json)
   ```
3. Escribe la unión: claves nuevas de ambos + valor resuelto para las compartidas. Comillas, comas y tipos importan.
4. Vuelve a parsear el resultado y ejecuta la validación del repo (esquema, tests de config).

Riesgos:
- **Arrays:** no son conjuntos. Un lado puede haber reordenado o borrado un elemento a propósito; pregunta antes de concatenar.
- **YAML:** indentación, anclas (`&`/`*`) y valores `null` frente a ausente; comprueba con `python3 -c 'import yaml,sys; yaml.safe_load(sys.stdin)'` solo si PyYAML ya está instalado.
- **TOML:** tablas `[seccion]` duplicadas son error de sintaxis; fusiona el contenido, no la cabecera.
- **Archivos generados:** si el JSON/YAML se genera desde otra fuente, edita la fuente y regenera.

Verificación: parseo del resultado + `git diff --check` + diff de claves + validación del proyecto.

### Markdown y documentación

Los conflictos en docs suelen ser de párrafos, encabezados o enlaces. La regla es **conservar información**, no ganar una discusión de estilo.

```text
<<<<<<< HEAD
### Instalación
Usa `npm install`.
=======
### Instalación (sin red)
Usa `npm ci --offline` cuando exista caché.
>>>>>>> docs/offline
```

Resolución razonable (si ambas aplican):

```md
### Instalación

Usa `npm install`. Si ya hay caché y no hay red, usa `npm ci --offline`.
```

Riesgos:
- **Frontmatter:** si hay `---` al inicio, fusiona claves como en YAML; no rompas los delimitadores.
- **Enlaces relativos:** comprueba que los destinos existan tras el merge, sobre todo si se renombró un archivo.
- **Numeración y tablas:** renumera solo la tabla afectada; no reformates todo el documento.
- **Bloques de código:** si ambos lados editaron el mismo bloque, trata el fragmento como código y aplica las reglas de la sección anterior.

Verificación: leer el resultado, comprobar enlaces y frontmatter, `grep -R -n -E '^(<<<<<<<|=======|>>>>>>>)' docs/`, `git diff --check`.

### Lockfiles

**Nunca** edites `package-lock.json`, `poetry.lock`, `go.sum`, `pnpm-lock.yaml`, `Cargo.lock` ni `composer.lock` a mano: son artefactos generados. Un "merge bonito" puede dejar versiones imposibles.

Procedimiento:
1. Identifica el gestor por el nombre del archivo y lee la sección de dependencias en cada versión con `git show :2:` / `git show :3:`.
2. Pregunta al usuario si el objetivo es conservar las dependencias de ambas ramas o las de una sola.
3. Regenera con la herramienta del repo **usando caché local**, sin instalar nada nuevo:
   | Archivo | Comando orientativo (solo si la herramienta ya existe) |
   | --- | --- |
   | `package-lock.json` | `npm install --package-lock-only --offline` |
   | `pnpm-lock.yaml` | `pnpm install --lockfile-only --offline` |
   | `yarn.lock` | `yarn install --mode=update-lockfile --offline` |
   | `poetry.lock` | `poetry lock --no-update` (requiere caché; si intenta red, detente) |
   | `go.sum` | `go mod tidy` con el module cache ya poblado |
   | `Cargo.lock` | `cargo update --offline` |
4. Revisa el diff del lockfile: solo deberían cambiar las entradas esperadas. Si aparece una subida de versión inesperada, pregunta.

Si no hay caché o el comando intenta acceder a la red, **detente**: no fuerces `--force`, no borres el lockfile y no edites a mano. Explica la limitación y propón regenerar cuando haya red, con permiso.

Verificación: comando de validación/instalación en modo offline del ecosistema + diff del lockfile + tests.

### Binarios, imágenes y borrado vs modificado

Git no puede combinar bytes. Para binarios, muestra las opciones con comandos de solo lectura:

```bash
git ls-files -u <archivo>
git show :2:<archivo> > /tmp/ours-copy   # solo inspección, fuera del repo
git show :3:<archivo> > /tmp/theirs-copy
```

Luego pregunta: ¿conservar `ours`, conservar `theirs` o guardar ambos con nombres distintos y actualizar las referencias? No elijas por extensión ni por tamaño.

Para `deleted by us` / `deleted by them`:
1. Busca referencias al archivo (`grep -R -n "nombre" .`) y lee el log (`git log --oneline -- <archivo>`).
2. Pregunta si el borrado fue intencional. Un lado puede haber movido el archivo y el otro seguir usándolo.
3. Tras la decisión (siempre con permiso): `git rm <archivo>` si se confirma el borrado, o `git add <archivo>` si se recupera.

Verificación: el archivo elegido abre correctamente, no queda ruta referenciada sin archivo, `git status --short` muestra solo los cambios esperados.

### Verificación por tipo

| Tipo | Marcadores | Sintaxis / validación | Comportamiento |
| --- | --- | --- | --- |
| Código | `grep` en archivos tocados | `git diff --check`, compilación si existe | Tests del proyecto |
| JSON / YAML / TOML | `grep` | parseo + validación de esquema | Tests de config |
| Markdown / docs | `grep` en `docs/` | frontmatter y enlaces | Lectura del diff |
| Lockfiles | `grep` | regeneración offline + diff | Instalación offline + tests |
| Binarios / borrado | `git ls-files -u` | apertura del archivo | Búsqueda de referencias |

### Checklist compartida

- `git diff --name-only --diff-filter=U` queda vacío **después** de `git add` (solo con permiso).
- `grep -R -n -E '^(<<<<<<<|=======|>>>>>>>)'` da 0 resultados en el alcance acordado.
- `git diff --check` sin avisos de whitespace.
- Tests o validación local ejecutados antes de `git add`, con el mismo resultado que antes del merge.
- Cada decisión queda registrada en el informe con `archivo:línea` y el criterio elegido por el usuario.
- Sin `--abort`, `--ours`, `--theirs`, `reset --hard`, `push` ni cambios fuera de los archivos acordados.

## EN

Strategies are **proposals**, not decisions: show them to the user, wait for the choice and apply only what was agreed. All commands are read-only except those marked "after confirmation". If a tool is missing or does not work offline, say so and do not install it just to resolve the conflict.

### Inspect without destroying anything

```bash
git status --short --branch          # operation in progress and files
git diff --name-only --diff-filter=U # unmerged files only
git ls-files -u <file>               # stages 1=base, 2=ours, 3=theirs
git show :2:<file>                   # "ours" version (read-only)
git show :3:<file>                   # "theirs" version (read-only)
```

The stage numbers explain why a deleted file has no markers: one version is missing. Use `git show :1:` (base) to understand what was there before.

### Code

**Additive case:** both sides added different functions. Keep both and remove only the markers.

```text
<<<<<<< HEAD
function parseDate(value) { ... }
=======
function formatDate(value) { ... }
>>>>>>> feature
```

```js
function parseDate(value) { ... }
function formatDate(value) { ... }
```

**Exclusive case:** both changed the same rule. Do not average them: ask which behaviour is wanted and document the criterion. If both rules are needed in different contexts, extract a parameterized function instead of choosing:

```js
// after deciding with the user
function retryDelayMs(attempt, { jitter = false } = {}) {
  const base = 250 * attempt;
  return jitter ? base + Math.floor(Math.random() * 50) : base;
}
```

Risks to watch:
- **`await` order and side effects:** when combining blocks, preserve the original evaluation order.
- **Imports:** if you keep code from both sides, merge imports without duplicates.
- **Null-safety / types:** do not mix a `?.` branch with a strict check without reviewing `null`/`undefined` cases.
- **Tests:** if logic changed, ask for a characterization test before calling the merge good.

Verification: marker grep → `git diff --check` → project tests (`npm test`, `./gradlew test --offline`, `python -m pytest -q`, `flutter test`, as applicable).

### JSON / YAML / TOML

**Do not pick a whole file.** Compare keys: usually one side added keys and the other changed values, so the right resolution is the union of keys with the agreed value for overlaps.

```json
// before the conflict: each side had part of the config
{
  "timeoutMs": 5000,
  "retries": 2
}
```

Steps:
1. Parse both versions separately to catch broken syntax:
   ```bash
   git show :2:config.json | python3 -m json.tool >/dev/null
   git show :3:config.json | python3 -m json.tool >/dev/null
   ```
2. List and compare keys from each side (read-only):
   ```bash
   python3 -c 'import json,sys; d=json.load(sys.stdin); print(sorted(d))' < <(git show :2:config.json)
   python3 -c 'import json,sys; d=json.load(sys.stdin); print(sorted(d))' < <(git show :3:config.json)
   ```
3. Write the union: new keys from both sides plus the resolved value for shared ones. Quotes, commas and types matter.
4. Parse the result again and run repo validation (schema, config tests).

Risks:
- **Arrays:** they are not sets. One side may have reordered or removed an element on purpose; ask before concatenating.
- **YAML:** indentation, anchors (`&`/`*`) and `null` versus missing; check with `python3 -c 'import yaml,sys; yaml.safe_load(sys.stdin)'` only if PyYAML is already installed.
- **TOML:** duplicate `[section]` tables are a syntax error; merge contents, not headers.
- **Generated files:** if the JSON/YAML comes from another source, edit the source and regenerate.

Verification: parse the result + `git diff --check` + key diff + project validation.

### Markdown and docs

Doc conflicts are usually paragraphs, headings or links. The rule is **preserve information**, not win a style argument.

```text
<<<<<<< HEAD
### Installation
Use `npm install`.
=======
### Installation (offline)
Use `npm ci --offline` when a cache exists.
>>>>>>> docs/offline
```

Reasonable resolution (if both apply):

```md
### Installation

Use `npm install`. If a cache already exists and there is no network, use `npm ci --offline`.
```

Risks:
- **Frontmatter:** if there is a leading `---`, merge keys as with YAML; do not break the delimiters.
- **Relative links:** check destinations after the merge, especially if a file was renamed.
- **Numbering and tables:** renumber only the affected table; do not reformat the whole document.
- **Code blocks:** if both sides edited the same block, treat it as code and apply the previous section's rules.

Verification: read the result, check links and frontmatter, `grep -R -n -E '^(<<<<<<<|=======|>>>>>>>)' docs/`, `git diff --check`.

### Lockfiles

**Never** hand-edit `package-lock.json`, `poetry.lock`, `go.sum`, `pnpm-lock.yaml`, `Cargo.lock` or `composer.lock`: they are generated artifacts. A "pretty merge" can leave impossible versions.

Procedure:
1. Identify the manager by filename and read the dependency section in each version with `git show :2:` / `git show :3:`.
2. Ask whether the goal is to keep dependencies from both branches or from one only.
3. Regenerate with the repo tool **from local cache**, installing nothing new:
   | File | Indicative command (only if the tool already exists) |
   | --- | --- |
   | `package-lock.json` | `npm install --package-lock-only --offline` |
   | `pnpm-lock.yaml` | `pnpm install --lockfile-only --offline` |
   | `yarn.lock` | `yarn install --mode=update-lockfile --offline` |
   | `poetry.lock` | `poetry lock --no-update` (needs cache; stop if it reaches the network) |
   | `go.sum` | `go mod tidy` with an already populated module cache |
   | `Cargo.lock` | `cargo update --offline` |
4. Review the lockfile diff: only expected entries should change. If an unexpected version bump appears, ask.

If there is no cache or the command tries to reach the network, **stop**: do not force it, do not delete the lockfile and do not edit it by hand. Explain the limitation and propose regenerating with network access, with permission.

Verification: offline ecosystem validation/install command + lockfile diff + tests.

### Binaries, images and deleted vs modified

Git cannot combine bytes. Show options with read-only commands:

```bash
git ls-files -u <file>
git show :2:<file> > /tmp/ours-copy   # inspection only, outside the repo
git show :3:<file> > /tmp/theirs-copy
```

Then ask: keep `ours`, keep `theirs`, or keep both under different names and update references? Do not choose by extension or size.

For `deleted by us` / `deleted by them`:
1. Search for references (`grep -R -n "name" .`) and read the history (`git log --oneline -- <file>`).
2. Ask whether the deletion was intentional. One side may have moved the file while the other still uses it.
3. After the decision (always with permission): `git rm <file>` if deletion is confirmed, or `git add <file>` if it is restored.

Verification: the chosen file opens correctly, no referenced path is missing, `git status --short` shows only expected changes.

### Verification by type

| Type | Markers | Syntax / validation | Behaviour |
| --- | --- | --- | --- |
| Code | grep in touched files | `git diff --check`, compile if available | Project tests |
| JSON / YAML / TOML | grep | parse + schema validation | Config tests |
| Markdown / docs | grep in `docs/` | frontmatter and links | Read the diff |
| Lockfiles | grep | offline regeneration + diff | Offline install + tests |
| Binaries / deletion | `git ls-files -u` | file opens | Reference search |

### Shared checklist

- `git diff --name-only --diff-filter=U` is empty **after** `git add` (only with permission).
- `grep -R -n -E '^(<<<<<<<|=======|>>>>>>>)'` returns 0 results in the agreed scope.
- `git diff --check` has no whitespace warnings.
- Local tests or validation ran before `git add`, with the same result as before the merge.
- Every decision is recorded in the report with `file:line` and the user's chosen criterion.
- No `--abort`, `--ours`, `--theirs`, `reset --hard`, `push` or changes outside the agreed files.
