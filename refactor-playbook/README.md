# Refactor Playbook

- **ID / ID:** `refactor-playbook`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** Skills-only / Solo skills
- **Path / Ruta:** `refactor-playbook/`

## Description / Descripción

- **ES:** Libro de jugadas para refactorings seguros y atómicos: extraer función, renombrar, inlinear, simplificar condicionales e introducir constantes, con pasos, riesgos y verificación con tests o búsqueda. Solo skills, sin red.
- **EN:** Playbook for safe atomic refactorings: extract function, rename, inline, simplify conditionals and introduce constants, with steps, risks and verification through tests or search. Skills only, no network.

## Permissions / Permisos

- Permissions / Permisos: none / ninguno

## Skills

- `skills/refactor-playbook.md`
- `skills/refactor-playbook/por-lenguaje.md`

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
