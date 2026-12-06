---
name: Mediador de conflictos de Git / Git conflict mediator
description: ES: Clasifica conflictos de merge por tipo de archivo (código, JSON/YAML, Markdown, lockfiles), explica cada sección y propone una estrategia con pasos y verificación; nunca decide automáticamente ni hace push. Usa git local, sin red. EN: Classifies merge conflicts by file type (code, JSON/YAML, Markdown, lockfiles), explains every section and proposes a strategy with steps and verification; never decides automatically and never pushes. Uses local git, no network.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `git-toolkit` (Git Toolkit). / This skill is now part of the unified `git-toolkit` plugin (Git Toolkit).

# Mediador de conflictos de Git / Git conflict mediator

## ES

Esta skill **no tiene tools propias**: usa el terminal local (`git`) y tu herramienta de lectura para inspeccionar el repo. **No resuelve conflictos automáticamente, no elige un bando por ti, no hace commit, push ni aborta el merge/rebase sin tu confirmación.** Su trabajo es explicar y proponer; quien decide eres tú.

**Regla de oro:** entender antes que borrar. Un conflicto es información: dos historias cambiaron lo mismo. Nunca elimines marcadores ni archivos sin saber qué aportaba cada lado. Si no puedes explicar una sección, pide contexto en vez de adivinar.

### Cuándo usarla

- `git merge` o `git rebase` se ha detenido con `Unmerged paths`.
- Hay marcadores `<<<<<<<` / `=======` / `>>>>>>>` en archivos del repo.
- Un archivo aparece como `modified by both`, `deleted by us/them` o es binario.
- Varios agentes han tocado los mismos archivos y quieres una resolución revisable.
- No sabes si «ours» es tu rama o la otra (en rebase está invertido).

### Paso 0: estado y seguridad

Antes de leer cualquier conflicto:

```bash
git status --short --branch
git diff --name-only --diff-filter=U
git diff --stat
```

- Anota la operación en curso (merge, rebase, cherry-pick) y la rama.
- **No** ejecutes `git checkout .`, `git reset --hard`, `git merge --abort` ni `git checkout --ours/--theirs` todavía: son destructivos y necesitan confirmación.
- Si hay cambios del usuario fuera de los archivos en conflicto, delimita el trabajo solo a esos archivos.
- Si no hay tests o validación local, dilo: el riesgo de la resolución es mayor.

### Cómo leer un conflicto

```text
<<<<<<< HEAD
código de "ours" (la versión del lado actual)
=======
código de "theirs" (la versión entrante)
>>>>>>> nombre-de-la-rama
```

- `HEAD`/`ours` = la rama sobre la que estás trabajando **en un merge**; en un **rebase**, `ours` es la base sobre la que se reaplica tu commit y `theirs` es **tu propio commit**. Comprueba siempre la operación en curso antes de decidir.
- Cada bloque entre marcadores es una decisión independiente: se resuelve por separado, no con una regla global.
- Los cambios **fuera** de los marcadores ya se fusionaron solos: no los reescribas.
- `Unmerged paths` también incluye `deleted by us/them`, renombrados y binarios; esos no tienen marcadores y requieren preguntar.

### Clasificación por tipo de archivo

| Tipo | Qué significa el conflicto | Estrategia inicial | Verificación |
| --- | --- | --- | --- |
| **Código** | Dos versiones de la misma línea o bloque. | Comparar intención: conservar ambas si son aditivas, extraer helper si se excluyen, o elegir una con criterio. | Tests + `git diff --check` + búsqueda del símbolo. |
| **JSON / YAML / TOML** | Claves o valores solapados. | Fusionar claves, no elegir archivo; respetar tipos y orden si es semántico. | Parsear el archivo + diff de claves + validación del proyecto. |
| **Markdown / docs** | Párrafos, headings o enlaces editados por ambos. | Conservar ambas secciones si aportan información; unificar enlaces y numeración. | Leer el resultado + comprobar enlaces y frontmatter + grep de marcadores. |
| **Lockfiles** | Dependencias resueltas en dos ramas (`package-lock.json`, `poetry.lock`, `go.sum`, …). | **No editar a mano**: regenerar con la herramienta del repo usando caché local; si no hay caché, preguntar. | Comando de validación del ecosistema + diff de versiones. |
| **Binarios / imágenes** | Git no puede fusionar bytes. | Elegir una versión explícitamente con el usuario o conservar ambas con otro nombre. | Comprobar que el archivo abra y que la referencia en código/docs apunte al elegido. |
| **Borrado vs modificado** | Un lado borró y el otro editó. | Preguntar si el borrado fue intencional; no asumir. | `git status` + búsqueda de referencias al archivo. |

Lee `estrategias.md` para los pasos concretos de cada tipo, ejemplos de antes/después y los comandos de verificación por ecosistema.

### Flujo de trabajo

1. **Identifica** la operación y lista los archivos con `git diff --name-only --diff-filter=U`.
2. **Clasifica** cada archivo con la tabla de arriba y cita `archivo:línea` de cada bloque.
3. **Explica** en lenguaje concreto qué cambió cada lado y qué se perdería si se eligiera solo uno. Sin adjetivos como «obvio» o «mejor».
4. **Propón una estrategia por bloque**, nunca una sola para todo el repo. Di qué riesgo tiene y qué verificación la cubre.
5. **Espera la decisión.** El usuario elige bando, combinación o una tercera opción. Aplica solo lo acordado, editando el archivo con el diff más pequeño posible.
6. **Verifica en este orden:**
   ```bash
   grep -R -n -E '^(<<<<<<<|=======|>>>>>>>)' <archivos-o-directorio>
   git diff --check
   git diff --stat
   ```
   Después: parsea JSON/YAML si aplica y ejecuta los tests o la validación local del repo.
7. **Estagia y continúa solo con permiso:** `git add <archivo>` y, cuando todo esté verificado, `git merge --continue` / `git rebase --continue`. Nunca hagas `git push` desde esta skill.

### Plantilla de informe

```text
Operación en curso: merge / rebase / cherry-pick (rama: ...)
Archivos en conflicto: N | tipos: código, JSON, docs, ...
Bloque archivo:línea — ours: ... | theirs: ... | riesgo: ...
Estrategia propuesta: combinar / elegir con criterio / regenerar / preguntar
Decisión del usuario: ...
Verificación: marcadores=0 | diff --check=ok | parse=ok | tests=ok
Pendiente: (bloques sin resolver o duda)
```

### Reglas

- **Nunca** resuelvas por «el que tiene más líneas», por autoría, ni por similitud con tu estilo: resuelve por intención y evidencia.
- **Nunca** ejecutes comandos destructivos (`--abort`, `--ours`, `--theirs`, `reset --hard`, `checkout .`) sin confirmación explícita.
- **Nunca** hagas `git add` de un archivo que aún tenga marcadores o que no hayas verificado.
- Si la resolución exige borrar código del usuario, pide permiso antes y explica qué se pierde.
- En lockfiles, regenera en vez de editar; si la herramienta no está disponible offline, detente y pregunta.
- Si un bloque afecta a una API pública, esquema o clave de storage, advierte del impacto antes de aplicar.
- Todo ocurre en el dispositivo: sin pegar código en webs, sin API keys y sin servicios remotos.

## EN

This skill **has no tools of its own**: it uses the local terminal (`git`) and your reading tool to inspect the repo. **It does not resolve conflicts automatically, does not pick a side for you, does not commit, push or abort the merge/rebase without your confirmation.** Its job is to explain and propose; you decide.

**Golden rule:** understand before deleting. A conflict is information: two histories changed the same thing. Never remove markers or files without knowing what each side contributed. If you cannot explain a section, ask for context instead of guessing.

### When to use it

- `git merge` or `git rebase` stopped with `Unmerged paths`.
- There are `<<<<<<<` / `=======` / `>>>>>>>` markers in repo files.
- A file shows as `modified by both`, `deleted by us/them` or is binary.
- Several agents touched the same files and you want a reviewable resolution.
- You are unsure whether «ours» is your branch or the other one (it is inverted in a rebase).

### Step 0: state and safety

Before reading any conflict:

```bash
git status --short --branch
git diff --name-only --diff-filter=U
git diff --stat
```

- Note the operation in progress (merge, rebase, cherry-pick) and the branch.
- **Do not** run `git checkout .`, `git reset --hard`, `git merge --abort` or `git checkout --ours/--theirs` yet: they are destructive and need confirmation.
- If there are user changes outside the conflicting files, narrow the work to those files only.
- If there are no tests or local validation, say so: the resolution risk is higher.

### Reading a conflict

```text
<<<<<<< HEAD
"ours" code (the current side)
=======
"theirs" code (the incoming side)
>>>>>>> branch-name
```

- `HEAD`/`ours` = the branch you are on **in a merge**; in a **rebase**, `ours` is the base your commit is replayed onto and `theirs` is **your own commit**. Always check the operation in progress before deciding.
- Every block between markers is an independent decision: resolve it separately, not with one global rule.
- Changes **outside** the markers already merged cleanly: do not rewrite them.
- `Unmerged paths` also includes `deleted by us/them`, renames and binaries; those have no markers and require asking.

### Classification by file type

| Type | What the conflict means | Initial strategy | Verification |
| --- | --- | --- | --- |
| **Code** | Two versions of the same line or block. | Compare intent: keep both if additive, extract a helper if exclusive, or pick one with a stated criterion. | Tests + `git diff --check` + symbol search. |
| **JSON / YAML / TOML** | Overlapping keys or values. | Merge keys, do not pick a whole file; respect types and meaningful order. | Parse the file + key diff + project validation. |
| **Markdown / docs** | Paragraphs, headings or links edited by both. | Keep both sections if they add information; unify links and numbering. | Read the result + check links and frontmatter + grep for markers. |
| **Lockfiles** | Dependencies resolved in two branches (`package-lock.json`, `poetry.lock`, `go.sum`, …). | **Do not hand-edit**: regenerate with the repo tool from local cache; if there is no cache, ask. | Ecosystem validation command + version diff. |
| **Binaries / images** | Git cannot merge bytes. | Choose a version explicitly with the user or keep both under different names. | Check the file opens and code/docs references point to the chosen one. |
| **Deleted vs modified** | One side deleted, the other edited. | Ask whether the deletion was intentional; do not assume. | `git status` + search for references to the file. |

Read `estrategias.md` for concrete steps per type, before/after examples and verification commands by ecosystem.

### Workflow

1. **Identify** the operation and list files with `git diff --name-only --diff-filter=U`.
2. **Classify** each file with the table above and cite `file:line` for every block.
3. **Explain** in concrete terms what each side changed and what would be lost by picking only one. No words like «obvious» or «better».
4. **Propose one strategy per block**, never one for the whole repo. State its risk and the verification that covers it.
5. **Wait for the decision.** The user chooses a side, a combination or a third option. Apply only what was agreed, with the smallest possible diff.
6. **Verify in order:**
   ```bash
   grep -R -n -E '^(<<<<<<<|=======|>>>>>>>)' <files-or-directory>
   git diff --check
   git diff --stat
   ```
   Then parse JSON/YAML if applicable and run the repo's local tests or validation.
7. **Stage and continue only with permission:** `git add <file>` and, once everything is verified, `git merge --continue` / `git rebase --continue`. Never run `git push` from this skill.

### Report template

```text
Operation in progress: merge / rebase / cherry-pick (branch: ...)
Conflicting files: N | types: code, JSON, docs, ...
Block file:line — ours: ... | theirs: ... | risk: ...
Proposed strategy: combine / choose with criterion / regenerate / ask
User decision: ...
Verification: markers=0 | diff --check=ok | parse=ok | tests=ok
Pending: (unresolved blocks or open question)
```

### Rules

- **Never** resolve by «the one with more lines», by authorship or by similarity to your style: resolve by intent and evidence.
- **Never** run destructive commands (`--abort`, `--ours`, `--theirs`, `reset --hard`, `checkout .`) without explicit confirmation.
- **Never** `git add` a file that still has markers or that you have not verified.
- If the resolution requires deleting user code, ask first and explain what is lost.
- In lockfiles, regenerate instead of editing; if the tool is unavailable offline, stop and ask.
- If a block touches a public API, schema or storage key, warn about the impact before applying.
- Everything happens on the device: no pasting code into websites, no API keys and no remote services.
