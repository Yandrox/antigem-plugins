# Jugadas por lenguaje / Moves by language

## ES

Los ejemplos son mínimos y preservan el comportamiento. Cópialos como **idea**, no como parche literal: adapta nombres y tipos a tu archivo. Todos los comandos de verificación usan herramientas ya instaladas en el proyecto; si no están, dilo y no las instales solo para verificar.

### JavaScript / TypeScript

**Extraer función**

```js
// antes
const totals = orders.filter(o => o.status === 'paid').map(o => o.amount * (1 + o.tax));

// después
const isPaid = order => order.status === 'paid';
const withTax = order => order.amount * (1 + order.tax);
const totals = orders.filter(isPaid).map(withTax);
```

Riesgo: capturar una variable mutable del bucle en la nueva closure. Verifica que la expresión extraída no dependa de `i` cambiante y que los tests sigan iguales.

**Renombrar**

```ts
// antes: getUserData(...)
// después: findActiveUser(...)
```

Pasos: `grep -R -n "getUserData" src test docs`, cambiar declaración y todas las referencias, repetir el grep (0 resultados), ejecutar tests. Ojo con `export default`, claves de objeto, mocks y strings usados en reflexión.

**Inlinear**

```js
// antes
function isEmpty(value) { return value == null || value === ''; }
if (isEmpty(name)) return;

// después
if (name == null || name === '') return;
```

Riesgo: perder una abstracción que se usaba en otros archivos. Si el grep encuentra más usos, no inlines; extrae o deja la función.

**Simplificar condicional**

```js
// antes
if (user) {
  if (user.active) return user.name;
}
return 'anonymous';

// después
if (!user?.active) return 'anonymous';
return user.name;
```

Riesgo: `?.` trata `null` y `undefined` igual; comprueba que eso sea lo que querías. Haz una tabla `user` → resultado y ejecútala en tests.

**Introducir constante**

```ts
const RETRY_DELAY_MS = 250;
await sleep(RETRY_DELAY_MS);
```

Riesgo: la constante compartida por valores que en realidad debían variar por entorno. Si hay dos significados distintos, usa dos constantes.

Verificación local: `node --check archivo.js`, `tsc --noEmit` (si está instalado), `npm test` (si el proyecto define el script), `grep -R -n "viejo" src test`.

### Kotlin

**Extraer función**

```kotlin
// antes
val total = items.filter { it.paid }.sumOf { it.amount * (1 + it.tax) }

// después
private fun Item.finalAmount(): Double = amount * (1 + tax)
val total = items.filter { it.paid }.sumOf { it.finalAmount() }
```

Riesgo: cambiar la visibilidad o capturar `this` del exterior. Mantén la función `private` salvo que se reuse, y pasa lo que necesite como parámetro.

**Renombrar**

```kotlin
// antes: fun fetchUserData()
// después: fun loadActiveUser()
```

Busca declaración, llamadas, tests y cualquier nombre en `when`/`sealed class` o recursos que dependa del símbolo. Compila después del renombrado.

**Inlinear**

```kotlin
// antes
private fun isBlank(value: String?) = value.isNullOrEmpty()
if (isBlank(name)) return

// después
if (name.isNullOrEmpty()) return
```

Riesgo: reutilización futura o pérdida de una regla de negocio con nombre. Si el nombre aporta significado, no inlines.

**Simplificar condicional**

```kotlin
// antes
val label = if (order != null) {
    if (order.paid) "paid" else "pending"
} else {
    "none"
}

// después
val label = when {
    order == null -> "none"
    order.paid -> "paid"
    else -> "pending"
}
```

Riesgo: orden de las ramas y null-safety. Comprueba cada rama con un test; `when` evalúa de arriba abajo.

**Introducir constante**

```kotlin
companion object {
    const val RETRY_DELAY_MS = 250
}
```

Riesgo: `const val` solo admite tipos primitivos y String; para objetos usa `val`. No muevas la constante a un companion si el ámbito real es un solo archivo: usa `private const val` arriba del archivo.

Verificación local: `./gradlew test --offline`, `./gradlew compileKotlin --offline` (si el wrapper y la caché existen), `grep -R -n "viejo" .`.

### Python

**Extraer función**

```python
# antes
totals = [o.amount * (1 + o.tax) for o in orders if o.status == "paid"]

# después
def final_amount(order):
    return order.amount * (1 + order.tax)

totals = [final_amount(o) for o in orders if o.status == "paid"]
```

Riesgo: closures sobre variables de bucle o mutar argumentos. Pasa solo lo que la función necesita y no modifiques el objeto de entrada.

**Renombrar**

```python
# antes: def get_user_data(...)
# después: def find_active_user(...)
```

Busca en `src`, `tests` y configs: `grep -R -n "get_user_data" .`. Revisa también strings en `%`/`format`, nombres de columnas y exports de `__init__.py`.

**Inlinear**

```python
# antes
def is_empty(value):
    return value is None or value == ""

if is_empty(name):
    return

# después
if name is None or name == "":
    return
```

Riesgo: perder una función usada por tests u otros módulos. Confirma con grep antes de borrarla.

**Simplificar condicional**

```python
# antes
if user is not None:
    if user.active:
        return user.name
return "anonymous"

# después
if user is None or not user.active:
    return "anonymous"
return user.name
```

Riesgo: usar `if not user` en vez de `if user is None` cambia el comportamiento para objetos falsy. Mantén la comprobación explícita.

**Introducir constante**

```python
TIMEOUT_SECONDS = 5

response = client.get(url, timeout=TIMEOUT_SECONDS)
```

Riesgo: constantes en módulos importados por todos lados; cambiarlas afecta a muchos tests. Pon la constante en el módulo dueño del valor.

Verificación local: `python -m pytest -q` (si pytest está instalado), `python -m compileall -q .`, `grep -R -n "viejo" .`.

### Dart / Flutter

**Extraer método**

```dart
// antes
final total = orders.where((o) => o.paid).map((o) => o.amount * (1 + o.tax)).fold(0.0, (a, b) => a + b);

// después
double _finalAmount(Order o) => o.amount * (1 + o.tax);
final total = orders.where((o) => o.paid).map(_finalAmount).fold(0.0, (a, b) => a + b);
```

Riesgo: perder el contexto de `BuildContext` o estado del widget. Extrae solo lógica pura; si necesita estado, pásalo como parámetro.

**Renombrar**

```dart
// antes: Widget _buildOldHeader()
// después: Widget _buildOrderHeader()
```

Busca en `lib` y `test`. Los nombres de métodos privados (prefijo `_`) no cruzan archivos, pero los públicos sí: actualiza también docs y ejemplos.

**Inlinear**

```dart
// antes
bool _isBlank(String? value) => value == null || value.isEmpty;
if (_isBlank(name)) return;

// después
if (name == null || name.isEmpty) return;
```

Riesgo: quitar una regla con nombre que se usa en validación y UI. Si ambas capas la comparten, conserva el método.

**Simplificar condicional**

```dart
// antes
String label;
if (order == null) {
  label = 'none';
} else {
  label = order.paid ? 'paid' : 'pending';
}

// después
final label = order == null ? 'none' : (order.paid ? 'paid' : 'pending');
```

Riesgo: ternarios anidados poco legibles. Si hay más de dos ramas, usa `switch` en vez de encadenar `?:`.

**Introducir constante**

```dart
static const Duration retryDelay = Duration(milliseconds: 250);
```

Riesgo: poner la constante en un widget y compartirla desde otro sitio. Prefiere un archivo de constantes o `static const` en la clase dueña.

Verificación local: `flutter test`, `dart analyze`, `grep -R -n "viejo" lib test`.

### Verificación por ecosistema

| Lenguaje | Tests | Sintaxis / análisis | Búsqueda |
| --- | --- | --- | --- |
| JS/TS | `npm test` si hay script | `node --check`, `tsc --noEmit` | `grep -R -n "viejo" src test` |
| Kotlin | `./gradlew test --offline` | `./gradlew compileKotlin --offline` | `grep -R -n "viejo" .` |
| Python | `python -m pytest -q` | `python -m compileall -q .` | `grep -R -n "viejo" .` |
| Dart | `flutter test` | `dart analyze` | `grep -R -n "viejo" lib test` |

### Checklist compartida

- `git diff --check` sin avisos de whitespace.
- `git diff --stat` pequeño: una jugada, pocos archivos.
- El símbolo o literal viejo da 0 coincidencias en el alcance acordado.
- Tests antes y después con el mismo resultado.
- Sin cambios de formato mezclados y sin dependencias nuevas.

## EN

The examples are minimal and preserve behaviour. Treat them as **ideas**, not literal patches: adapt names and types to your file. All verification commands use tools already installed in the project; if they are missing, say so and do not install them just to verify.

### JavaScript / TypeScript

**Extract function**

```js
// before
const totals = orders.filter(o => o.status === 'paid').map(o => o.amount * (1 + o.tax));

// after
const isPaid = order => order.status === 'paid';
const withTax = order => order.amount * (1 + order.tax);
const totals = orders.filter(isPaid).map(withTax);
```

Risk: capturing a mutable loop variable in the new closure. Check that the extracted expression does not depend on a changing `i` and that tests still pass.

**Rename**

```ts
// before: getUserData(...)
// after: findActiveUser(...)
```

Steps: `grep -R -n "getUserData" src test docs`, change the declaration and every reference, repeat the grep (0 results), run tests. Watch for `export default`, object keys, mocks and strings used via reflection.

**Inline**

```js
// before
function isEmpty(value) { return value == null || value === ''; }
if (isEmpty(name)) return;

// after
if (name == null || name === '') return;
```

Risk: losing an abstraction used in other files. If grep finds more uses, do not inline; extract it or leave the function.

**Simplify conditional**

```js
// before
if (user) {
  if (user.active) return user.name;
}
return 'anonymous';

// after
if (!user?.active) return 'anonymous';
return user.name;
```

Risk: `?.` treats `null` and `undefined` the same; check that this is what you meant. Write a `user` → result table and test it.

**Introduce constant**

```ts
const RETRY_DELAY_MS = 250;
await sleep(RETRY_DELAY_MS);
```

Risk: a shared constant for values that should vary by environment. If there are two meanings, use two constants.

Local verification: `node --check file.js`, `tsc --noEmit` (if installed), `npm test` (if the project defines the script), `grep -R -n "old" src test`.

### Kotlin

**Extract function**

```kotlin
// before
val total = items.filter { it.paid }.sumOf { it.amount * (1 + it.tax) }

// after
private fun Item.finalAmount(): Double = amount * (1 + tax)
val total = items.filter { it.paid }.sumOf { it.finalAmount() }
```

Risk: changing visibility or capturing the outer `this`. Keep it `private` unless reused, and pass whatever it needs as parameters.

**Rename**

```kotlin
// before: fun fetchUserData()
// after: fun loadActiveUser()
```

Search the declaration, calls, tests and any `when`/`sealed class` names or resources depending on the symbol. Compile after renaming.

**Inline**

```kotlin
// before
private fun isBlank(value: String?) = value.isNullOrEmpty()
if (isBlank(name)) return

// after
if (name.isNullOrEmpty()) return
```

Risk: future reuse or losing a named business rule. If the name carries meaning, do not inline.

**Simplify conditional**

```kotlin
// before
val label = if (order != null) {
    if (order.paid) "paid" else "pending"
} else {
    "none"
}

// after
val label = when {
    order == null -> "none"
    order.paid -> "paid"
    else -> "pending"
}
```

Risk: branch order and null-safety. Test every branch; `when` evaluates top to bottom.

**Introduce constant**

```kotlin
companion object {
    const val RETRY_DELAY_MS = 250
}
```

Risk: `const val` only supports primitives and String; use `val` for objects. If the scope is one file, prefer a top-level `private const val`.

Local verification: `./gradlew test --offline`, `./gradlew compileKotlin --offline` (when wrapper and cache exist), `grep -R -n "old" .`.

### Python

**Extract function**

```python
# before
totals = [o.amount * (1 + o.tax) for o in orders if o.status == "paid"]

# after
def final_amount(order):
    return order.amount * (1 + order.tax)

totals = [final_amount(o) for o in orders if o.status == "paid"]
```

Risk: closures over loop variables or mutating arguments. Pass only what the function needs and do not modify the input object.

**Rename**

```python
# before: def get_user_data(...)
# after: def find_active_user(...)
```

Search in `src`, `tests` and configs: `grep -R -n "get_user_data" .`. Also check strings in `%`/`format`, column names and `__init__.py` exports.

**Inline**

```python
# before
def is_empty(value):
    return value is None or value == ""

if is_empty(name):
    return

# after
if name is None or name == "":
    return
```

Risk: removing a function used by tests or other modules. Confirm with grep first.

**Simplify conditional**

```python
# before
if user is not None:
    if user.active:
        return user.name
return "anonymous"

# after
if user is None or not user.active:
    return "anonymous"
return user.name
```

Risk: using `if not user` instead of `if user is None` changes behaviour for falsy objects. Keep the explicit check.

**Introduce constant**

```python
TIMEOUT_SECONDS = 5

response = client.get(url, timeout=TIMEOUT_SECONDS)
```

Risk: constants imported everywhere; changing one affects many tests. Put it in the module that owns the value.

Local verification: `python -m pytest -q` (if pytest is installed), `python -m compileall -q .`, `grep -R -n "old" .`.

### Dart / Flutter

**Extract method**

```dart
// before
final total = orders.where((o) => o.paid).map((o) => o.amount * (1 + o.tax)).fold(0.0, (a, b) => a + b);

// after
double _finalAmount(Order o) => o.amount * (1 + o.tax);
final total = orders.where((o) => o.paid).map(_finalAmount).fold(0.0, (a, b) => a + b);
```

Risk: losing `BuildContext` or widget state. Extract pure logic only; if it needs state, pass it as a parameter.

**Rename**

```dart
// before: Widget _buildOldHeader()
// after: Widget _buildOrderHeader()
```

Search in `lib` and `test`. Private names (prefix `_`) do not cross files, but public ones do: update docs and examples too.

**Inline**

```dart
// before
bool _isBlank(String? value) => value == null || value.isEmpty;
if (_isBlank(name)) return;

// after
if (name == null || name.isEmpty) return;
```

Risk: removing a named rule shared by validation and UI. If both layers use it, keep the method.

**Simplify conditional**

```dart
// before
String label;
if (order == null) {
  label = 'none';
} else {
  label = order.paid ? 'paid' : 'pending';
}

// after
final label = order == null ? 'none' : (order.paid ? 'paid' : 'pending');
```

Risk: hard-to-read nested ternaries. If there are more than two branches, use `switch` instead of chaining `?:`.

**Introduce constant**

```dart
static const Duration retryDelay = Duration(milliseconds: 250);
```

Risk: putting the constant on a widget and sharing it from elsewhere. Prefer a constants file or `static const` on the owning class.

Local verification: `flutter test`, `dart analyze`, `grep -R -n "old" lib test`.

### Verification by ecosystem

| Language | Tests | Syntax / analysis | Search |
| --- | --- | --- | --- |
| JS/TS | `npm test` if a script exists | `node --check`, `tsc --noEmit` | `grep -R -n "old" src test` |
| Kotlin | `./gradlew test --offline` | `./gradlew compileKotlin --offline` | `grep -R -n "old" .` |
| Python | `python -m pytest -q` | `python -m compileall -q .` | `grep -R -n "old" .` |
| Dart | `flutter test` | `dart analyze` | `grep -R -n "old" lib test` |

### Shared checklist

- `git diff --check` with no whitespace warnings.
- Small `git diff --stat`: one move, few files.
- The old symbol or literal gives 0 matches in the agreed scope.
- Tests before and after with the same result.
- No mixed formatting changes and no new dependencies.
