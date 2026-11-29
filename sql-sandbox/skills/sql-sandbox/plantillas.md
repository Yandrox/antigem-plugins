# Plantillas SQL Sandbox / SQL Sandbox templates

## ES

Sustituye `<base.db>`, `<copia.db>` y `<salida>` por rutas reales entre comillas. Salvo la sección 6, todo abre la base en modo solo lectura y escribe solo archivos nuevos. En este teléfono el cliente `sqlite3` de android-sdk puede no ejecutarse; las versiones con `python3` son equivalentes y funcionan siempre.

### 1. Comprobación previa

```bash
DB="<base.db>"
file "$DB"
ls -l "$DB"
sha256sum "$DB"
sqlite3 -readonly -bail "$DB" 'PRAGMA integrity_check; SELECT count(*) FROM sqlite_master;'
```

Sin cliente (o si falla), con el módulo de Python:

```bash
python3 - "<base.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
db = sys.argv[1]
con = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
print("sqlite:", sqlite3.sqlite_version)
print("integrity:", con.execute("PRAGMA integrity_check").fetchone()[0])
def q(name):
    return '"' + name.replace('"', '""') + '"'
for (name,) in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
    n = con.execute("SELECT COUNT(*) FROM " + q(name)).fetchone()[0]
    print(f"{name}: {n} filas")
con.close()
PY
```

En bases grandes cambia `integrity_check` por `quick_check`. Si el resultado no es `ok`, no sigas: informa del problema.

### 2. Explorar sin escribir

Cliente:

```bash
sqlite3 -readonly -header -column "$DB" '.tables'
sqlite3 -readonly "$DB" '.schema orders'
sqlite3 -readonly -header -column "$DB" 'SELECT * FROM orders ORDER BY id LIMIT 20;'
```

Python (la consulta devuelve tuplas; añade `con.row_factory = sqlite3.Row` si prefieres acceder por nombre de columna):

```bash
python3 - "<base.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
con = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True)
for row in con.execute("SELECT id, status, updated_at FROM orders WHERE status = ? ORDER BY id LIMIT 20", ("pending",)):
    print(row)
con.close()
PY
```

Cualquier intento de escribir responde `attempt to write a readonly database`. Esa es la señal de que la apertura es correcta.

### 3. Explicar la consulta (`EXPLAIN QUERY PLAN`)

Cliente:

```bash
sqlite3 -readonly -header -column "$DB" \
  "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE status = 'pending' ORDER BY id;"
```

Python, con parámetros:

```bash
python3 - "<base.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
con = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True)
sql = "SELECT id, status FROM orders WHERE status = ? ORDER BY id"
for row in con.execute("EXPLAIN QUERY PLAN " + sql, ("pending",)):
    print(" | ".join(str(x) for x in row))
con.close()
PY
```

| Lo que aparece | Significado | Acción |
| --- | --- | --- |
| `SCAN orders` | Recorre la tabla entera. | Valorar un índice en la copia. |
| `SEARCH orders USING INDEX ...` | Usa índice. | Bien; revisa que sea el esperado. |
| `USING COVERING INDEX` | El índice cubre las columnas. | Mejor: no busca filas extra. |
| `USE TEMP B-TREE FOR ORDER BY` | Ordena fuera del índice. | Probar índice que incluya la columna ordenada. |
| `CORRELATED SCALAR SUBQUERY` | Subconsulta por fila. | Revisar agregación o join. |

`EXPLAIN QUERY PLAN` no ejecuta la consulta ni cambia la base.

### 4. Exportar a CSV

Cliente (SQLite reciente):

```bash
sqlite3 -readonly -header -csv "$DB" \
  "SELECT id, status, updated_at FROM orders WHERE status = 'pending' ORDER BY id;" > "<salida>.csv"
head -n 3 "<salida>.csv"
wc -l "<salida>.csv"
```

Python, sin dependencias y con parámetros:

```bash
python3 - "<base.db>" "<salida>.csv" <<'PY'
import csv, sqlite3, sys
from pathlib import Path
db, out = sys.argv[1], sys.argv[2]
con = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
sql = "SELECT id, status, updated_at FROM orders WHERE status = ? ORDER BY id"
cur = con.execute(sql, ("pending",))
cols = [d[0] for d in cur.description]
n = 0
with open(out, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(cols)
    for row in cur:
        w.writerow(row)
        n += 1
print("filas exportadas:", n)
con.close()
PY
```

### 5. Exportar a JSON

Cliente:

```bash
sqlite3 -readonly -json "$DB" \
  "SELECT id, status, updated_at FROM orders WHERE status = 'pending' ORDER BY id;" > "<salida>.json"
python3 -m json.tool "<salida>.json" | head -n 12
```

Python (structure portable con `ensure_ascii=False`):

```bash
python3 - "<base.db>" "<salida>.json" <<'PY'
import json, sqlite3, sys
from pathlib import Path
db, out = sys.argv[1], sys.argv[2]
con = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
sql = "SELECT id, status, updated_at FROM orders WHERE status = ? ORDER BY id"
cur = con.execute(sql, ("pending",))
cols = [d[0] for d in cur.description]
rows = [dict(zip(cols, row)) for row in cur]
with open(out, "w", encoding="utf-8") as f:
    json.dump({"source": Path(db).name, "rows": rows}, f, ensure_ascii=False, indent=2)
print("filas exportadas:", len(rows))
con.close()
PY
```

Para tablas grandes, escribe el JSON por lotes en vez de juntar `rows` en memoria, o filtra por rango de `id`.

### 6. Escribir con red de seguridad

Primero la copia (nunca escribas directamente en el original):

```bash
DB="<base.db>"
COPIA="$DB.bak.$(date +%Y%m%d-%H%M%S)"
cp -p "$DB" "$COPIA"
ls -l "$DB" "$COPIA"
```

Después edita **solo** la tabla, el `WHERE`, los parámetros y el límite de este guion. Por defecto simula; añade `--apply` para confirmar:

```bash
python3 - "<copia.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
db = sys.argv[1]
apply = "--apply" in sys.argv
table = "orders"
where = "status = ? AND updated_at < ?"
wparams = ("pending", "2026-01-01")
new_status = "archived"
limit = 100
con = sqlite3.connect(db)
cur = con.cursor()
cur.execute("BEGIN IMMEDIATE")
ids = [r[0] for r in cur.execute(f"SELECT id FROM {table} WHERE {where}", wparams)]
print("filas que coinciden:", len(ids))
if len(ids) > limit:
    con.rollback()
    raise SystemExit(f"ABORTADO: {len(ids)} filas > límite {limit}; estrecha el WHERE")
cur.execute(f"UPDATE {table} SET status = ? WHERE {where}", (new_status, *wparams))
changes = cur.rowcount
remaining = cur.execute(f"SELECT COUNT(*) FROM {table} WHERE {where}", wparams).fetchone()[0]
print("changes:", changes, "sin aplicar:", remaining)
if changes != len(ids) or remaining != 0:
    con.rollback()
    print("ROLLBACK: los números no coinciden")
elif not apply:
    con.rollback()
    print("SIMULACIÓN: nada escrito; vuelve a ejecutar con --apply")
else:
    con.commit()
    print("COMMIT: comprueba integridad y diffs")
con.close()
PY
```

Para ejecutarlo de verdad: `python3 - "<copia.db>" --apply <<'PY' ... PY` (mismo guion). Si algo falla, la copia con fecha permite volver atrás.

Versión solo con cliente, para ver y deshacer antes de decidir:

```bash
sqlite3 -bail "$COPIA" <<'SQL'
BEGIN IMMEDIATE;
SELECT COUNT(*) FROM orders WHERE status = 'pending' AND updated_at < '2026-01-01';
UPDATE orders SET status = 'archived' WHERE status = 'pending' AND updated_at < '2026-01-01';
SELECT changes();
ROLLBACK;
SQL
```

Cambia `ROLLBACK` por `COMMIT` **después** de revisar el recuento.

### 7. Verificación antes/después

```bash
sha256sum "$DB" "$COPIA"
sqlite3 -readonly -bail "$DB" 'PRAGMA integrity_check;'
python3 - "$DB" <<'PY'
import sqlite3, sys
from pathlib import Path
con = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True)
print("orders:", con.execute("SELECT COUNT(*) FROM orders").fetchone()[0])
print("pending:", con.execute("SELECT COUNT(*) FROM orders WHERE status = 'pending'").fetchone()[0])
con.close()
PY
diff -u "<antes.csv>" "<despues.csv>" | head -n 40
```

Compara hash de la copia, integridad, recuentos y diff. Si el original cambió de hash sin que lo pidieras, para y avisa.

### Problemas comunes

| Síntoma | Causa | Acción |
| --- | --- | --- |
| `cannot execute: required file not found` al llamar a `sqlite3` | Binario x86-64 en proot arm64. | Usa las recetas Python o instala `sqlite3` nativo una vez. |
| `attempt to write a readonly database` | Apertura en `mode=ro` funcionando. | No es un error: trabaja sobre la copia. |
| `database is locked` | Otra conexión tiene el bloqueo. | Pregunta antes de esperar; no mates procesos ajenos. |
| `file is not a database` | Ruta equivocada o archivo corrupto. | Comprueba `file`, `sha256sum` e integridad. |
| `.mode json` desconocido | SQLite < 3.32. | Exporta JSON con Python. |
| El CSV tiene comas dentro de valores | Separadores correctos. | Usa siempre `csv.writer`, no concatenación manual. |
| Exportación JSON muy lenta o sin memoria | Tabla demasiado grande. | Filtra por rangos y escribe por lotes. |

## EN

Replace `<base.db>`, `<copy.db>` and `<output>` with real quoted paths. Except section 6, everything opens the database read-only and writes only new files. On this phone the android-sdk `sqlite3` client may fail to run; the `python3` versions are equivalent and always work.

### 1. Preflight

```bash
DB="<base.db>"
file "$DB"
ls -l "$DB"
sha256sum "$DB"
sqlite3 -readonly -bail "$DB" 'PRAGMA integrity_check; SELECT count(*) FROM sqlite_master;'
```

Without a working CLI, use Python's module:

```bash
python3 - "<base.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
db = sys.argv[1]
con = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
print("sqlite:", sqlite3.sqlite_version)
print("integrity:", con.execute("PRAGMA integrity_check").fetchone()[0])
def q(name):
    return '"' + name.replace('"', '""') + '"'
for (name,) in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
    n = con.execute("SELECT COUNT(*) FROM " + q(name)).fetchone()[0]
    print(f"{name}: {n} rows")
con.close()
PY
```

For large databases use `quick_check` instead of `integrity_check`. If the result is not `ok`, stop and report it.

### 2. Explore without writing

CLI:

```bash
sqlite3 -readonly -header -column "$DB" '.tables'
sqlite3 -readonly "$DB" '.schema orders'
sqlite3 -readonly -header -column "$DB" 'SELECT * FROM orders ORDER BY id LIMIT 20;'
```

Python (rows are tuples; add `con.row_factory = sqlite3.Row` to address columns by name):

```bash
python3 - "<base.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
con = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True)
for row in con.execute("SELECT id, status, updated_at FROM orders WHERE status = ? ORDER BY id LIMIT 20", ("pending",)):
    print(row)
con.close()
PY
```

Any write attempt returns `attempt to write a readonly database`. That is the sign the open mode is correct.

### 3. Explain the query (`EXPLAIN QUERY PLAN`)

CLI:

```bash
sqlite3 -readonly -header -column "$DB" \
  "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE status = 'pending' ORDER BY id;"
```

Python, with parameters:

```bash
python3 - "<base.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
con = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True)
sql = "SELECT id, status FROM orders WHERE status = ? ORDER BY id"
for row in con.execute("EXPLAIN QUERY PLAN " + sql, ("pending",)):
    print(" | ".join(str(x) for x in row))
con.close()
PY
```

| What you see | Meaning | Action |
| --- | --- | --- |
| `SCAN orders` | Full table pass. | Consider an index on the copy. |
| `SEARCH orders USING INDEX ...` | Index used. | Good; check it is the expected one. |
| `USING COVERING INDEX` | Index covers the columns. | Better: no extra row lookup. |
| `USE TEMP B-TREE FOR ORDER BY` | Sorting outside the index. | Try an index including the ordered column. |
| `CORRELATED SCALAR SUBQUERY` | Subquery per row. | Review aggregation or join. |

`EXPLAIN QUERY PLAN` does not run the query or change the database.

### 4. Export to CSV

CLI (recent SQLite):

```bash
sqlite3 -readonly -header -csv "$DB" \
  "SELECT id, status, updated_at FROM orders WHERE status = 'pending' ORDER BY id;" > "<output>.csv"
head -n 3 "<output>.csv"
wc -l "<output>.csv"
```

Python, no dependencies and with parameters:

```bash
python3 - "<base.db>" "<output>.csv" <<'PY'
import csv, sqlite3, sys
from pathlib import Path
db, out = sys.argv[1], sys.argv[2]
con = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
sql = "SELECT id, status, updated_at FROM orders WHERE status = ? ORDER BY id"
cur = con.execute(sql, ("pending",))
cols = [d[0] for d in cur.description]
n = 0
with open(out, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(cols)
    for row in cur:
        w.writerow(row)
        n += 1
print("rows exported:", n)
con.close()
PY
```

### 5. Export to JSON

CLI:

```bash
sqlite3 -readonly -json "$DB" \
  "SELECT id, status, updated_at FROM orders WHERE status = 'pending' ORDER BY id;" > "<output>.json"
python3 -m json.tool "<output>.json" | head -n 12
```

Python (portable structure with `ensure_ascii=False`):

```bash
python3 - "<base.db>" "<output>.json" <<'PY'
import json, sqlite3, sys
from pathlib import Path
db, out = sys.argv[1], sys.argv[2]
con = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
sql = "SELECT id, status, updated_at FROM orders WHERE status = ? ORDER BY id"
cur = con.execute(sql, ("pending",))
cols = [d[0] for d in cur.description]
rows = [dict(zip(cols, row)) for row in cur]
with open(out, "w", encoding="utf-8") as f:
    json.dump({"source": Path(db).name, "rows": rows}, f, ensure_ascii=False, indent=2)
print("rows exported:", len(rows))
con.close()
PY
```

For large tables, stream the JSON in batches instead of building `rows` in memory, or filter by an `id` range.

### 6. Write with a safety net

Make the copy first (never write to the original):

```bash
DB="<base.db>"
COPIA="$DB.bak.$(date +%Y%m%d-%H%M%S)"
cp -p "$DB" "$COPIA"
ls -l "$DB" "$COPIA"
```

Then edit **only** the table, `WHERE`, parameters and row limit in this script. It simulates by default; add `--apply` to confirm:

```bash
python3 - "<copy.db>" <<'PY'
import sqlite3, sys
from pathlib import Path
db = sys.argv[1]
apply = "--apply" in sys.argv
table = "orders"
where = "status = ? AND updated_at < ?"
wparams = ("pending", "2026-01-01")
new_status = "archived"
limit = 100
con = sqlite3.connect(db)
cur = con.cursor()
cur.execute("BEGIN IMMEDIATE")
ids = [r[0] for r in cur.execute(f"SELECT id FROM {table} WHERE {where}", wparams)]
print("matching rows:", len(ids))
if len(ids) > limit:
    con.rollback()
    raise SystemExit(f"ABORTED: {len(ids)} rows > limit {limit}; narrow the WHERE")
cur.execute(f"UPDATE {table} SET status = ? WHERE {where}", (new_status, *wparams))
changes = cur.rowcount
remaining = cur.execute(f"SELECT COUNT(*) FROM {table} WHERE {where}", wparams).fetchone()[0]
print("changes:", changes, "remaining:", remaining)
if changes != len(ids) or remaining != 0:
    con.rollback()
    print("ROLLBACK: numbers do not match")
elif not apply:
    con.rollback()
    print("DRY RUN: nothing written; run again with --apply")
else:
    con.commit()
    print("COMMIT: check integrity and diffs")
con.close()
PY
```

To really apply it: `python3 - "<copy.db>" --apply <<'PY' ... PY` (same script). If anything fails, the dated copy lets you go back.

CLI-only version, to preview and undo before deciding:

```bash
sqlite3 -bail "$COPIA" <<'SQL'
BEGIN IMMEDIATE;
SELECT COUNT(*) FROM orders WHERE status = 'pending' AND updated_at < '2026-01-01';
UPDATE orders SET status = 'archived' WHERE status = 'pending' AND updated_at < '2026-01-01';
SELECT changes();
ROLLBACK;
SQL
```

Change `ROLLBACK` to `COMMIT` **after** reviewing the count.

### 7. Before/after verification

```bash
sha256sum "$DB" "$COPIA"
sqlite3 -readonly -bail "$DB" 'PRAGMA integrity_check;'
python3 - "$DB" <<'PY'
import sqlite3, sys
from pathlib import Path
con = sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True)
print("orders:", con.execute("SELECT COUNT(*) FROM orders").fetchone()[0])
print("pending:", con.execute("SELECT COUNT(*) FROM orders WHERE status = 'pending'").fetchone()[0])
con.close()
PY
diff -u "<before.csv>" "<after.csv>" | head -n 40
```

Compare the copy's hash, integrity, counts and diff. If the original changed hash without you asking, stop and report it.

### Common issues

| Symptom | Cause | Action |
| --- | --- | --- |
| `cannot execute: required file not found` from `sqlite3` | x86-64 binary in arm64 proot. | Use the Python recipes or install native `sqlite3` once. |
| `attempt to write a readonly database` | `mode=ro` open working. | Not an error: work on the copy. |
| `database is locked` | Another connection holds the lock. | Ask before waiting; do not kill other processes. |
| `file is not a database` | Wrong path or corrupt file. | Check `file`, `sha256sum` and integrity. |
| Unknown `.mode json` | SQLite < 3.32. | Export JSON with Python. |
| Commas inside CSV values | Correct separators. | Always use `csv.writer`, never manual concatenation. |
| Slow or out-of-memory JSON export | Table too large. | Filter by ranges and write in batches. |
