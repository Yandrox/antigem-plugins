# APK Recon

- **ID / ID:** `apk-recon`
- **Version / Versión:** `1.0.0`
- **Type / Tipo:** Skills-only / Solo skills
- **Path / Ruta:** `apk-recon/`

## Description / Descripción

- **ES:** Checklist guiado de reconocimiento de un APK local con REA: manifiesto, permisos peligrosos, componentes exportados, firma, ABIs nativos y strings sospechosos, con informe Markdown ordenado por riesgo.
- **EN:** Guided reconnaissance checklist for a local APK using REA: manifest, dangerous permissions, exported components, signature, native ABIs and suspicious strings, with a risk-ranked Markdown report.

## Permissions / Permisos

- Permissions / Permisos: none / ninguno

## Skills

- `skills/apk-recon.md`
- `skills/apk-recon/riesgos.md`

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
