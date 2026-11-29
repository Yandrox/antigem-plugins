---
name: SQL Sandbox local seguro / Safe local SQL Sandbox
description: ES: Receta local para explorar bases SQLite sin modificarlas, entender el plan de una consulta, exportar a CSV/JSON y escribir cambios con copia, vista previa y rollback; avisa si el cliente sqlite3 no funciona y usa Python como alternativa. Solo skills, sin red. / EN: Local recipe to explore SQLite databases without modifying them, understand a query plan, export to CSV/JSON and write changes with a backup, preview and rollback; warns when the sqlite3 CLI is broken and falls back to Python. Skills only, no network.
---

# SQL Sandbox local seguro / Safe local SQL Sandbox

## ES

Esta skill **no tiene tools propias**: da recetas para el terminal del teléfono (proot Ubuntu o Termux) con el cliente `sqlite3` y el módulo `sqlite3` de `python3`. Sirve para mirar una base de datos **sin tocarla**, saber por qué una consulta va lenta y, si hace falta, cambiar datos de forma reversible. Nada se envía a ningún servicio.

**Regla de oro:** explora siempre en modo solo lectura. Para escribir, haz una copia con fecha, cuenta las filas que va a afectar el cambio, usa una transacción y confirma solo si los números coinciden. La base original nunca es el archivo de destino de un experimento.

### Cuándo usarla

- Abrir una base `.db`/`.sqlite` del teléfono y ver tablas, esquema y número de filas sin alterarla.
- Saber si una consulta usa índice o recorre la tabla completa (`EXPLAIN QUERY PLAN`).
- Exportar el resultado de una consulta a CSV o JSON para revisarlo o compartirlo.
- Preparar un `UPDATE`/`DELETE` y ver antes cuántas filas tocaría, con salida limpia si algo falla.
- Comprobar la integridad de una base antes y después de tocarla.

### Comprobar el entorno

Antes de dar cualquier receta, comprueba qué hay instalado y si el cliente funciona de verdad:

```bash
proot-distro login ubuntu -- bash -lc 'for c in sqlite3 python3; do printf "%-8s " "$c"; command -v "$c" || echo FALTA; done; sqlite3 --version 2>&1 | head -n 2; python3 -c "import sqlite3; print(sqlite3.sqlite_version)"'
```

En este teléfono puede aparecer `sqlite3` en el `PATH` pero fallar con `cannot execute: required file not found`: el binario de android-sdk es x86-64 y proot es arm64. **No insistas con ese cliente**: usa las recetas con `python3` (incluyen `sqlite3.sqlite_version` y funcionan igual) o instala el paquete nativo una sola vez, si hay red, con `apt-get install -y sqlite3`. La instalación es manual y única; las recetas posteriores siguen siendo offline.

### Elegir herramienta

| Necesidad | Herramienta | Por qué |
| --- | --- | --- |
| Ver tablas y esquema | `sqlite3 -readonly` o `sqlite_master` desde Python | Lee sin abrir la base para escritura. |
| Leer sin riesgo | `sqlite3 -readonly "$DB"` o `file:...?mode=ro` con `uri=True` | SQLite bloquea cualquier `INSERT`/`UPDATE`. |
| Entender una consulta | `EXPLAIN QUERY PLAN` | Muestra SCAN/SEARCH sin ejecutar la consulta. |
| Exportar CSV/JSON | `python3` con `csv` / `json` | Funciona aunque falte el cliente, sin librerías externas. |
| Cambiar datos | copia + `BEGIN IMMEDIATE` + `changes()` + rollback | El cambio se puede deshacer si el recuento no cuadra. |
| Verificar | `PRAGMA integrity_check`, `sha256sum`, `diff` | Compara antes/después sin suponer que salió bien. |

### Flujo de trabajo

1. **Pregunta la ruta y la intención.** No adivines la base ni ejecutes `UPDATE`/`DELETE` sin permiso explícito.
2. **Identifica el archivo** con `file`, `ls -l`, `sha256sum` y `PRAGMA integrity_check`. Anota el tamaño y el hash.
3. **Abre solo lectura** y lista tablas, esquema y recuentos. Si algo no cuadra, para ahí.
4. **Si es una consulta**, pide su `EXPLAIN QUERY PLAN` y explica SCAN frente a SEARCH antes de proponer índices. Los índices se crean solo en la copia.
5. **Si exportas**, escribe un archivo nuevo y comprueba cabecera y número de filas.
6. **Si escribes**, haz copia con fecha, vista previa con el mismo `WHERE`, límite máximo de filas, transacción y verificación. Muestra el resultado y pide confirmación antes de `COMMIT`.
7. **Informa** con comandos usados, filas afectadas, hash antes/después, rutas de copia y salida, y cualquier aviso. Nunca borres ni reemplaces el original.

### Reglas

- Modo solo lectura: en el cliente usa `-readonly`; en Python, `sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)`.
- Pasa siempre los valores como parámetros `?`; nunca los concatenes en la sentencia SQL.
- `VACUUM`, `PRAGMA journal_mode`, `ATTACH` y `CREATE INDEX` también escriben: solo en la copia.
- `EXPLAIN QUERY PLAN` no modifica la base; `SCAN` significa recorrido completo y `SEARCH ... USING INDEX` significa uso de índice.
- `.mode json` del cliente necesita SQLite 3.32 o superior; la exportación con Python funciona con cualquier versión razonable.
- `BEGIN IMMEDIATE` toma el bloqueo de escritura. Si aparece `database is locked`, pregunta antes de esperar o de tocar otros procesos.
- Para bases grandes usa `PRAGMA quick_check` y exporta por lotes; no cargues toda la tabla en memoria.
- Todo ocurre en el teléfono: sin API keys, sin subir la base y sin servicios remotos.

Lee `plantillas.md` para los comandos exactos: comprobación previa, consultas en solo lectura, `EXPLAIN QUERY PLAN`, exportación CSV/JSON, transacción con rollback, verificación y problemas comunes.

## EN

This skill **has no tools of its own**: it provides recipes for the phone terminal (proot Ubuntu or Termux) using the `sqlite3` CLI and Python's `sqlite3` module. It lets you inspect a database **without touching it**, see why a query is slow and, when needed, change data reversibly. Nothing is sent to any service.

**Golden rule:** always explore in read-only mode. To write, make a dated copy, count the rows the change would affect, use a transaction and commit only when the numbers match. The original database is never the destination of an experiment.

### When to use it

- Open a `.db`/`.sqlite` file from the phone and list tables, schema and row counts without altering it.
- Find out whether a query uses an index or scans the whole table (`EXPLAIN QUERY PLAN`).
- Export query results to CSV or JSON for review or sharing.
- Prepare an `UPDATE`/`DELETE` and see how many rows it would touch, with a clean exit if anything fails.
- Check database integrity before and after touching it.

### Check the environment

Before giving any recipe, check what is installed and whether the client actually runs:

```bash
proot-distro login ubuntu -- bash -lc 'for c in sqlite3 python3; do printf "%-8s " "$c"; command -v "$c" || echo MISSING; done; sqlite3 --version 2>&1 | head -n 2; python3 -c "import sqlite3; print(sqlite3.sqlite_version)"'
```

On this phone `sqlite3` may be on the `PATH` but fail with `cannot execute: required file not found`: the android-sdk binary is x86-64 while proot is arm64. **Do not insist on that client**: use the `python3` recipes (they report `sqlite3.sqlite_version` and work the same), or install the native package once, if there is network, with `apt-get install -y sqlite3`. Installation is manual and one-off; the recipes stay offline afterwards.

### Pick a tool

| Need | Tool | Why |
| --- | --- | --- |
| List tables and schema | `sqlite3 -readonly` or `sqlite_master` from Python | Reads without opening the database for writing. |
| Read safely | `sqlite3 -readonly "$DB"` or `file:...?mode=ro` with `uri=True` | SQLite blocks any `INSERT`/`UPDATE`. |
| Understand a query | `EXPLAIN QUERY PLAN` | Shows SCAN/SEARCH without running the query. |
| Export CSV/JSON | `python3` with `csv` / `json` | Works without the CLI and needs no extra libraries. |
| Change data | copy + `BEGIN IMMEDIATE` + `changes()` + rollback | The change can be undone if the count does not match. |
| Verify | `PRAGMA integrity_check`, `sha256sum`, `diff` | Compares before/after instead of assuming success. |

### Workflow

1. **Ask for the path and the intent.** Do not guess the database and never run `UPDATE`/`DELETE` without explicit permission.
2. **Identify the file** with `file`, `ls -l`, `sha256sum` and `PRAGMA integrity_check`. Record size and hash.
3. **Open read-only** and list tables, schema and row counts. If something looks wrong, stop there.
4. **For a query**, get its `EXPLAIN QUERY PLAN` and explain SCAN versus SEARCH before proposing indexes. Create indexes only on the copy.
5. **When exporting**, write a new file and check the header and row count.
6. **When writing**, make a dated copy, preview with the same `WHERE`, set a maximum row count, use a transaction and verify. Show the result and ask for confirmation before `COMMIT`.
7. **Report** commands used, affected rows, before/after hashes, copy and output paths and any warnings. Never delete or replace the original.

### Rules

- Read-only mode: use `-readonly` with the CLI and `sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)` in Python.
- Always pass values as `?` parameters; never concatenate them into SQL.
- `VACUUM`, `PRAGMA journal_mode`, `ATTACH` and `CREATE INDEX` write too: only on the copy.
- `EXPLAIN QUERY PLAN` does not change the database; `SCAN` means a full pass and `SEARCH ... USING INDEX` means index use.
- CLI `.mode json` needs SQLite 3.32+; Python export works with any reasonable version.
- `BEGIN IMMEDIATE` takes the write lock. On `database is locked`, ask before waiting or touching other processes.
- For large databases use `PRAGMA quick_check` and export in batches; do not load a whole table into memory.
- Everything happens on the phone: no API keys, no database uploads and no remote services.

Read `plantillas.md` for exact commands: preflight, read-only queries, `EXPLAIN QUERY PLAN`, CSV/JSON export, transaction with rollback, verification and common issues.
