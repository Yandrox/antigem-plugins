# SQL Sandbox

- **ID / ID:** `sql-sandbox`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** Skills-only / Solo skills
- **Path / Ruta:** `sql-sandbox/`

## Description / Descripción

- **ES:** Receta local para trabajar con bases SQLite sin estropear los datos: apertura en modo solo lectura, EXPLAIN QUERY PLAN, integridad, transacciones con rollback y exportación CSV/JSON, con comprobaciones y copia antes de escribir. Solo skills, sin red.
- **EN:** Local recipe to work with SQLite databases without damaging data: read-only opening, EXPLAIN QUERY PLAN, integrity checks, transactions with rollback and CSV/JSON export, with checks and a backup before writing. Skills only, no network.

## Permissions / Permisos

- Permissions / Permisos: none / ninguno

## Skills

- `skills/sql-sandbox.md`
- `skills/sql-sandbox/plantillas.md`

## Usage / Uso

- Install/enable the plugin in AntiGem and load/use its skills when relevant. / Instala/habilita el plugin en AntiGem y carga/usa sus skills cuando aplique.
- This plugin is guidance-only (no MCP tools). / Este plugin es solo de guía (sin tools MCP).

## Notes / Notas

- Offline-first; no secrets/credentials should be committed. / Offline-first; no se deben commitear secretos/credenciales.
- Catalog source of truth: `antigem-plugins.json` + this plugin's `manifest.json`. / Fuente de verdad del catálogo: `antigem-plugins.json` + el `manifest.json` del plugin.

## Validation / Validación

```bash
python3 scripts/validate_repo.py
```
