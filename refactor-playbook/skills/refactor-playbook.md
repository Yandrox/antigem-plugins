---
name: Libro de jugadas de refactoring / Refactor playbook
description: ES: Catálogo de transformaciones atómicas que preservan el comportamiento (extraer función, renombrar, inlinear, simplificar condicionales e introducir constantes) con pasos, riesgos y verificación con tests o búsqueda local, sin red. EN: Catalog of behaviour-preserving atomic refactorings (extract function, rename, inline, simplify conditionals and introduce constants) with steps, risks and verification through tests or local search, no network.
---

# Libro de jugadas de refactoring / Refactor playbook

## ES

Esta skill **no tiene tools propias**: es una guía para aplicar refactorings pequeños y comprobables en archivos locales, con el editor y el terminal del dispositivo. **No envía código a ningún servicio, no instala dependencias y no decide por ti**: propone una transformación, la aplicas y la verificas con tests o búsqueda. Cada jugada es reversible con `git` si working tree está bajo control.

**Regla de oro:** una transformación a la vez. El comportamiento observable no cambia: si los tests o la búsqueda dicen lo contrario, se deshace el paso y se revisa. Nunca mezcles el refactor con un cambio de funcionalidad o con un reformat masivo.

### Cuándo usarla

- Vas a tocar código que funciona pero está difícil de leer o de probar.
- Hay lógica repetida, condiciones anidadas, nombres engañosos o números mágicos.
- Un diff grande del que quieres sacar pasos pequeños y revisables.
- Necesitas renombrar un símbolo sin perder referencias en tests, docs o mini apps.
- Quieres dejar una secuencia clara de pasos para que otro agente continúe.

### Antes de empezar

1. **Pide ruta, lenguaje y objetivo.** Si no hay tests disponibles, di que el riesgo es mayor y propón primero un test de caracterización.
2. **Mira el estado.** `git status --short` y `git diff --stat` para no pisar trabajo ajeno; si el working tree tiene cambios, delimita el archivo concreto.
3. **Guarda una línea base.** Ejecuta la suite local y anota resultado; guarda el número de coincidencias del símbolo que vas a tocar (`grep -R -n "nombre" ...`).
4. **Elige solo una jugada** del catálogo de abajo para el primer paso.

### Catálogo de jugadas

| Transformación | Cuándo | Riesgo principal | Verificación |
| --- | --- | --- | --- |
| **Extraer función** | Un bloque hace una cosa identificable o se repite. | Capturar variables equivocadas o cambiar efectos secundarios. | Tests antes/después + revisar que el bloque original solo llame a la nueva función. |
| **Renombrar** | El nombre ya no describe el contenido. | Quedarse sin actualizar imports, strings, docs o API pública. | `grep -R` del nombre viejo debe dar 0 en el alcance + compilación/tests. |
| **Inlinear** | Un envoltorio de una línea no añade información. | Perder una abstracción útil o alterar orden de evaluación. | Diff mínimo + tests; si hay efectos, comprobar el orden de las llamadas. |
| **Simplificar condicional** | `if` anidados, booleanos compuestos, early returns ausentes. | Invertir una condición o cambiar el comportamiento con `null`/`undefined`. | Tabla de casos (entrada → salida) y tests de cada rama. |
| **Introducir constante** | Literales repetidos con significado (timeouts, límites, claves de estado). | Dar ámbito equivocado o usar la constante donde el valor debía variar. | `grep` del literal + tests; la constante se declara una sola vez. |

### Flujo de trabajo

1. **Delimita** el archivo y la función afectada; cita `archivo:línea` antes de tocar nada.
2. **Aplica la jugada** con el diff más pequeño posible. No reformatees el resto del archivo.
3. **Verifica en este orden:** tests locales → búsqueda del símbolo viejo → `git diff --check` → lectura del `git diff`.
4. **Si algo falla**, revierte ese paso (`git checkout -- archivo` si no had commit, o deshaz el hunk) y vuelve a plantear la jugada. No acumules fallos.
5. **Repite** con la siguiente transformación solo cuando la anterior esté verificada.
6. **Informa** con la plantilla de abajo y deja el working tree listo para revisión.

### Plantilla de informe

```text
Alcance: archivo:línea
Transformación: extraer función / renombrar / inlinear / simplificar / constante
Antes → después: (fragmentos mínimos)
Riesgo mitigado: ...
Verificación: tests antes=... después=... | grep viejo=... | git diff --check=ok
Pendiente: (siguiente jugada o duda)
```

### Reglas

- Los nombres públicos (exports, API, esquemas, claves de storage) solo se renombran si la búsqueda cubre todo el repo y la documentación.
- En código asíncrono, mantén el orden de `await`; extraer una función puede cambiar cuándo se evalúa una promesa.
- En lenguajes con null-safety o `const`, conserva las anotaciones y la inmutabilidad al extraer.
- Si la suite no existe, añade primero una prueba de caracterización; no presentes el refactor como "seguro" sin verificación.
- Usa solo herramientas ya disponibles en el proyecto: nada de `npx`, `pip install` ni descargas para verificar.
- Todo ocurre en el dispositivo: sin pegar código en webs, sin API keys y sin servicios remotos.

Lee `por-lenguaje.md` para los ejemplos concretos de antes/después en JS/TS, Kotlin, Python y Dart, y los comandos de verificación de cada ecosistema.

## EN

This skill **has no tools of its own**: it is a guide for applying small, checkable refactorings to local files with the device editor and terminal. **It does not send code anywhere, install dependencies or decide for you**: it proposes one transformation, you apply it and verify it with tests or search. Every move is reversible with `git` when the working tree is under control.

**Golden rule:** one transformation at a time. Observable behaviour must not change: if tests or search disagree, undo the step and rethink it. Never mix the refactor with a feature change or a mass reformat.

### When to use it

- You are about to touch working code that is hard to read or test.
- There is duplicated logic, nested conditions, misleading names or magic numbers.
- You want to split a large diff into small reviewable steps.
- You need to rename a symbol without losing references in tests, docs or mini apps.
- You want to leave a clear sequence of steps for another agent to continue.

### Before you start

1. **Ask for path, language and goal.** If no tests are available, say the risk is higher and propose a characterization test first.
2. **Check state.** Run `git status --short` and `git diff --stat` so you do not overwrite someone else's work; if there are user changes, narrow down the exact file.
3. **Record a baseline.** Run the local suite and note the result; record the number of matches for the symbol you will touch (`grep -R -n "name" ...`).
4. **Pick a single move** from the catalog below for the first step.

### Move catalog

| Transformation | When | Main risk | Verification |
| --- | --- | --- | --- |
| **Extract function** | A block does one identifiable thing or repeats. | Capturing the wrong variables or changing side effects. | Tests before/after + check the original block only calls the new function. |
| **Rename** | The name no longer describes the content. | Missing imports, strings, docs or public API. | `grep -R` of the old name must return 0 in scope + compile/tests. |
| **Inline** | A one-line wrapper adds no information. | Losing a useful abstraction or changing evaluation order. | Minimal diff + tests; check call order when there are effects. |
| **Simplify conditional** | Nested `if`s, compound booleans, missing early returns. | Inverting a condition or changing behaviour with `null`/`undefined`. | Case table (input → output) and tests for every branch. |
| **Introduce constant** | Repeated literals with meaning (timeouts, limits, state keys). | Wrong scope or using the constant where the value should vary. | `grep` of the literal + tests; constant declared once. |

### Workflow

1. **Scope** the file and function; cite `file:line` before touching anything.
2. **Apply the move** with the smallest possible diff. Do not reformat the rest of the file.
3. **Verify in order:** local tests → search for the old symbol → `git diff --check` → read the `git diff`.
4. **If something fails**, revert that step (`git checkout -- file` if uncommitted, or undo the hunk) and rethink the move. Do not stack failures.
5. **Repeat** with the next transformation only after the previous one is verified.
6. **Report** with the template below and leave the working tree ready for review.

### Report template

```text
Scope: file:line
Transformation: extract function / rename / inline / simplify / constant
Before → after: (minimal snippets)
Risk mitigated: ...
Verification: tests before=... after=... | old grep=... | git diff --check=ok
Pending: (next move or open question)
```

### Rules

- Only rename public names (exports, API, schemas, storage keys) if search covers the whole repo and the docs.
- In async code, preserve `await` order; extracting a function can change when a promise is evaluated.
- In null-safe or `const`-heavy languages, keep annotations and immutability when extracting.
- If there is no suite, add a characterization test first; do not call the refactor "safe" without verification.
- Use only tools already available in the project: no `npx`, `pip install` or downloads for verification.
- Everything happens on the device: no pasting code into websites, no API keys and no remote services.

Read `por-lenguaje.md` for concrete before/after examples in JS/TS, Kotlin, Python and Dart, plus verification commands for each ecosystem.
