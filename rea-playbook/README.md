# REA Playbook

- **ID / ID:** `rea-playbook`
- **Version / Versión:** `1.0.1`
- **Type / Tipo:** Skills-only / Solo skills
- **Path / Ruta:** `rea-playbook/`

## Description / Descripción

- **ES:** Árbol de decisión para usar REA bien: qué herramienta elegir según el artefacto, argumentos típicos y cómo leer el resultado, con resumen primero y detalle después. No duplica REA
- **EN:** Decision tree for using REA well: which tool to pick per artifact, typical arguments and how to read results, summary first and detail afterwards. It does not duplicate REA.

## Permissions / Permisos

- Permissions / Permisos: none / ninguno

## Skills

- `skills/rea-playbook.md`
- `skills/rea-playbook/flujos/apk.md`
- `skills/rea-playbook/flujos/dex.md`
- `skills/rea-playbook/flujos/elf.md`
- `skills/rea-playbook/flujos/memoria.md`
- `skills/rea-playbook/flujos/red.md`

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
