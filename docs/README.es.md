![PLUGINS: 33](../assets/badges/plugins.svg) ![MODE: 100% OFFLINE](../assets/badges/offline.svg) ![PLATFORM: ANTIGEM](../assets/badges/antigem.svg) ![LANG: ES · EN](../assets/badges/lang.svg) ![INSTALL: Yandrox/antigem-plugins](../assets/badges/install.svg)

[Leer el README en inglés](../README.md)

# Plugins comunitarios para AntiGem

Repositorio público con plugins y skills para AntiGem. Todo funciona offline: JavaScript incluido en cada plugin, sin CDNs ni servicios remotos.

## Instalar

En AntiGem: **Ajustes → Custom AntiGem Plugins → Repositories** y añade `Yandrox/antigem-plugins`.

## Plugins

## Cómo elegir un plugin

- **¿Necesitas una capacidad concreta?** Busca por ID/nombre en la tabla o navega por categorías.
- Los plugins **Solo skills** aportan guías/checklists (sin tools MCP ni worker). Los **MCP** exponen tools; revisa la columna *Permisos* antes de usarlos.
- **Permisos sensibles** (`debugger`, `tabs`, `scripting`, acceso amplio a hosts) significan que el plugin puede inspeccionar/controlar páginas o apps: úsalo solo cuando haga falta y revisa su README/manifest.
- Los **toolkits unificados** (`*-toolkit`) agrupan tools relacionadas para reducir solapamiento; algunos IDs antiguos se fusionaron (ver historial git).

## Categorías

- **Imagen y diseño**: [Image Toolkit](../image-toolkit/) (`image-toolkit`), [Theme Audit](../theme-audit/) (`theme-audit`)
- **Auditoría y calidad de código**: [API Contract Checker](../api-contract-checker/) (`api-contract-checker`), [Code Audit Toolkit](../code-audit-toolkit/) (`code-audit-toolkit`), [Markdown Link Checker](../markdown-link-checker/) (`markdown-link-checker`), [Quality Toolkit](../quality-toolkit/) (`quality-toolkit`), [Prompt Regression](../prompt-regression/) (`prompt-regression`), [Test Fixture Forge](../test-fixture-forge/) (`test-fixture-forge`)
- **Datos y archivos**: [Data Workbench](../data-workbench/) (`data-workbench`), [File & Media Toolkit](../file-media-toolkit/) (`file-media-toolkit`), [JSON Toolkit](../json-toolkit/) (`json-toolkit`), [Notes Bridge](../notes-bridge/) (`notes-bridge`), [Snippet Forge](../snippet-forge/) (`snippet-forge`), [SQL Sandbox](../sql-sandbox/) (`sql-sandbox`)
- **Pruebas y automatización**: [A11y Audit](../a11y-audit/) (`a11y-audit`), [Bot Forge](../bot-forge/) (`bot-forge`), [UI Test Toolkit](../ui-test-toolkit/) (`ui-test-toolkit`), [CI Bridge](../ci-bridge-mcp/) (`ci-bridge-mcp`), [Task Scheduler Guide](../task-scheduler-guide/) (`task-scheduler-guide`)
- **Handoff y operaciones**: [Storage Toolkit](../storage-toolkit/) (`storage-toolkit`), [Dependency Resolver](../dependency-resolver-mcp/) (`dependency-resolver-mcp`), [Handoff Toolkit](../handoff-toolkit/) (`handoff-toolkit`), [Long Run Guard](../long-run-guard/) (`long-run-guard`), [Plugin Profiler](../plugin-profiler-mcp/) (`plugin-profiler-mcp`), [Resource Governor](../resource-governor-mcp/) (`resource-governor-mcp`)
- **Git y flujo de trabajo**: [Git Toolkit](../git-toolkit/) (`git-toolkit`), [Refactor Playbook](../refactor-playbook/) (`refactor-playbook`)
- **Contenido y docs**: [Shortform Content Toolkit](../shortform-content-toolkit/) (`shortform-content-toolkit`)
- **Android / REA / mini apps / guías**: [Android Access Guide](../android-access-guide/) (`android-access-guide`), [APK Recon](../apk-recon/) (`apk-recon`), [Chrome API Compatibility](../chrome-api-compat/) (`chrome-api-compat`), [MiniApp Preflight](../miniapp-preflight/) (`miniapp-preflight`), [REA Playbook](../rea-playbook/) (`rea-playbook`)

| Plugin | ID | Versión | Tipo | Permisos | Descripción |
|--------|----|---------|------|----------|-------------|
| [A11y Audit](../a11y-audit/) | `a11y-audit` | 1.0.2 | MCP (3 herramientas) | Sensibles: scripting, tabs, activeTab, debugger, <all_urls> | Audita accesibilidad de mini apps y WebViews: contraste, zonas táctiles, ARIA, alt, foco y nombres; genera informe y correcciones. |
| [Android Access Guide](../android-access-guide/) | `android-access-guide` | 1.0.0 | Solo skills | Ninguno | Detecta el modo de acceso shell (ADB, Shizuku, root o ninguno), explica el riesgo y genera el comando exacto con pasos de activación. Solo skills, offline. |
| [API Contract Checker](../api-contract-checker/) | `api-contract-checker` | 1.0.0 | MCP (4 herramientas) | Limitados: antigemFiles | Detecta deriva entre contratos OpenAPI/Swagger/JSON Schema locales y el código: compara versiones, extrae rutas y campos y genera un informe Markdown, sin llamar a la API. Híbrido y offline. |
| [APK Recon](../apk-recon/) | `apk-recon` | 1.0.0 | Solo skills | Ninguno | Checklist guiado de reconocimiento de un APK local con REA: manifiesto, permisos peligrosos, componentes exportados, firma, ABIs nativos y strings sospechosos, con informe Markdown ordenado por riesgo. |
| [Bot Forge](../bot-forge/) | `bot-forge` | 1.0.2 | MCP (4 herramientas) | Limitados: storage, antigemFiles | Kit offline para diseñar, generar, auditar y documentar bots de Telegram y Discord. No envía mensajes ni usa tokens. |
| [UI Test Toolkit](../ui-test-toolkit/) | `ui-test-toolkit` | 1.0.0 | MCP (9 herramientas) | Sensibles: activeTab, debugger, scripting, tabs, <all_urls> | Kit offline unificado para pruebas UI: graba/reproduce flujos browser_mcp con aserciones y reportes, y graba/ejecuta/compara tests de mini apps con capturas. |
| [Image Toolkit](../image-toolkit/) | `image-toolkit` | 1.0.0 | MCP (15 herramientas) | Limitados: storage, antigemFiles | Kit offline unificado de imágenes y SVG para AntiGem: inspecciona/limpia metadatos (JPEG/PNG), extrae paletas y contraste WCAG, corta sprite sheets, anota capturas, genera gráficos SVG y assets (fondos/iconos/stickers) sin red. Incluye recetas locales de image-pipeline (ImageMagick/ffmpeg). |
| [Chrome API Compatibility](../chrome-api-compat/) | `chrome-api-compat` | 1.0.0 | Solo skills | Ninguno | Matriz bilingüe de las APIs chrome.* realmente implementadas en AntiGem (stubs y rechazos incluidos), plantillas de manifest.json mínimo y checklist para sustituir APIs de escritorio por equivalentes nativos. Solo skills, offline. |
| [CI Bridge](../ci-bridge-mcp/) | `ci-bridge-mcp` | 1.0.0 | MCP (4 herramientas) | Limitados: storage, antigemFiles | Orquesta pipelines CI/CD (GitHub Actions/GitLab CI) generando comandos/API requests seguros, tracking y descarga de artefactos; sin ejecutar ni exponer tokens. |
| [Code Audit Toolkit](../code-audit-toolkit/) | `code-audit-toolkit` | 1.0.0 | MCP (2 herramientas) | Limitados: antigemFiles | Kit offline unificado de auditoría de código: escaneo de secretos, auditoría de licencias, checklist de code review y traducción/normalización de stack traces. |
| [Storage Toolkit](../storage-toolkit/) | `storage-toolkit` | 1.0.0 | MCP (6 herramientas) | Limitados: storage, antigemFiles | Kit offline unificado de almacenamiento y configuración: escanea duplicados/restos y genera planes revisables (sin borrar nada), y crea snapshots/diffs/restauraciones selectivas de configuración. |
| [Data Workbench](../data-workbench/) | `data-workbench` | 1.0.0 | MCP (4 herramientas) | Limitados: antigemFiles, storage | Kit offline unificado para datos/texto: inspecciona y transforma CSV/TSV con reglas declarativas, y prueba/explica regex (JS/PCRE) con casos y riesgos. |
| [Dependency Resolver](../dependency-resolver-mcp/) | `dependency-resolver-mcp` | 1.0.0 | MCP (3 herramientas) | Limitados: storage, antigemFiles | Verifica dependencias de plugins/mini apps de AntiGem (manifest, permisos, binarios, versiones, conflictos) y sugiere instalación segura. |
| [File & Media Toolkit](../file-media-toolkit/) | `file-media-toolkit` | 1.0.0 | MCP (3 herramientas) | Limitados: antigemFiles | Kit offline unificado para archivos/media: inspecciona/planifica/reporta ZIP/TAR/TAR.GZ de forma segura y reúne recetas locales (proot) para PDF, OCR offline y subsetting de fuentes. |
| [Git Toolkit](../git-toolkit/) | `git-toolkit` | 1.0.0 | Solo skills | Ninguno | Kit Git offline unificado: Conventional Commits con scopes del repo, decisión patch/minor/major, checklist de merge (tests, versión en dos sitios, índice actualizado), generación de CHANGELOG.md desde git log y mediación de conflictos (código/JSON/YAML/Markdown/lockfiles) con pasos y verificación. Nunca hace push ni decide automáticamente. Solo skills, sin red. |
| [Handoff Toolkit](../handoff-toolkit/) | `handoff-toolkit` | 1.0.0 | MCP (5 herramientas) | Limitados: storage, antigemFiles | Kit offline unificado de handoff: genera un bloque Markdown portable para continuar una sesión en otro agente y empaqueta/migra proyectos entre teléfono y servidor remoto (VPS) con comandos seguros (rsync/ssh/tar), manifiestos y tracking. No ejecuta transferencias por sí mismo. |
| [Long Run Guard](../long-run-guard/) | `long-run-guard` | 1.0.0 | MCP (7 herramientas) | Limitados: storage | Mitiga cortes por timeout (~90s) en AntiGem con checkpoints y trabajo por tramos: guarda progreso, permite reanudar y guía al agente para evitar respuestas largas en silencio. Offline. |
| [JSON Toolkit](../json-toolkit/) | `json-toolkit` | 1.0.0 | MCP (6 herramientas) | Limitados: antigemFiles | Kit offline unificado para JSON: edita por JSON Pointer (RFC 6901) con diff/backup/dry_run e infiere/verifica JSON Schema desde muestras. |
| [Markdown Link Checker](../markdown-link-checker/) | `markdown-link-checker` | 1.0.0 | MCP (3 herramientas) | Limitados: antigemFiles | Recorre archivos Markdown locales y avisa de enlaces relativos, imágenes y anclas rotas, mayúsculas incorrectas y destinos inexistentes, con ruta y línea. Híbrido, offline y sin red. |
| [Quality Toolkit](../quality-toolkit/) | `quality-toolkit` | 1.0.0 | MCP (6 herramientas) | Limitados: antigemFiles | Kit offline unificado de calidad para plugins/MCP de AntiGem: valida/repara repos (manifest/skills/índice/README), reporta solapamientos para unificación (sin fusionar/borrar), diagnostica salud MCP local y lint de skills; incluye guías de upgrade y diseño de schemas. |
| [MiniApp Preflight](../miniapp-preflight/) | `miniapp-preflight` | 1.0.0 | Solo skills | Ninguno | Checklist bilingüe antes de firmar o instalar mini apps: manifest, permisos, AntiGem.*, bundle, consola, captura y clave; informe ✅/⚠️/❌. Solo skills, offline. |
| [Notes Bridge](../notes-bridge/) | `notes-bridge` | 1.0.0 | MCP (5 herramientas) | Limitados: antigemFiles | Exporta e importa notas y listas de notes_mcp a Markdown local con frontmatter, búsqueda full-text y deduplicación; prepara un plan para aplicar con notes_update. Híbrido y offline. |
| [Shortform Content Toolkit](../shortform-content-toolkit/) | `shortform-content-toolkit` | 1.0.0 | MCP (6 herramientas) | Limitados: antigemFiles, storage | Kit offline unificado para contenido short-form: genera/alinea/estiliza subtítulos (SRT/VTT) y analiza/varía guiones virales con hooks, ritmo y CTA. |
| [Plugin Profiler](../plugin-profiler-mcp/) | `plugin-profiler-mcp` | 1.0.0 | MCP (3 herramientas) | Limitados: storage, antigemFiles | Audita plugins de AntiGem (permisos, red, rutas sensibles, APIs peligrosas) y perfila su huella/CPU por muestreo; genera informe Markdown. |
| [Prompt Regression](../prompt-regression/) | `prompt-regression` | 1.0.2 | MCP (3 herramientas) | Limitados: storage, antigemFiles | Detecta deriva en las skills guardando casos entrada→salida con aserciones de formato, idioma, herramienta y longitud. |
| [REA Playbook](../rea-playbook/) | `rea-playbook` | 1.0.1 | Solo skills | Ninguno | Árbol de decisión para usar REA bien: qué herramienta elegir según el artefacto, argumentos típicos y cómo leer el resultado, con resumen primero y detalle después. No duplica REA |
| [Refactor Playbook](../refactor-playbook/) | `refactor-playbook` | 1.0.0 | Solo skills | Ninguno | Libro de jugadas para refactorings seguros y atómicos: extraer función, renombrar, inlinear, simplificar condicionales e introducir constantes, con pasos, riesgos y verificación con tests o búsqueda. Solo skills, sin red. |
| [Resource Governor](../resource-governor-mcp/) | `resource-governor-mcp` | 1.1.0 | MCP (5 herramientas) | Limitados: storage, antigemFiles | Monitoriza CPU, memoria y batería y gestiona límites/políticas para procesos lanzados por el agente; muestrea CPU% por delta y genera comandos seguros (nice/cpulimit/kill). |
| [Snippet Forge](../snippet-forge/) | `snippet-forge` | 1.0.0 | MCP (6 herramientas) | Limitados: antigemFiles | Biblioteca offline de snippets con variables {{nombre:valor}}, etiquetas por lenguaje, búsqueda y renderizado determinista; exporta a Markdown. Híbrido y sin red. |
| [SQL Sandbox](../sql-sandbox/) | `sql-sandbox` | 1.0.0 | Solo skills | Ninguno | Receta local para trabajar con bases SQLite sin estropear los datos: apertura en modo solo lectura, EXPLAIN QUERY PLAN, integridad, transacciones con rollback y exportación CSV/JSON, con comprobaciones y copia antes de escribir. Solo skills, sin red. |
| [Task Scheduler Guide](../task-scheduler-guide/) | `task-scheduler-guide` | 1.0.0 | Solo skills | Ninguno | Guía offline para programar tareas en Android: compara cron en proot, Termux:Tasker, WorkManager y AlarmManager con sus límites (Doze, permisos, reinicio, batería) y entrega una opción viable con pasos de activación y prueba. Solo skills, sin red. |
| [Test Fixture Forge](../test-fixture-forge/) | `test-fixture-forge` | 1.0.0 | MCP (2 herramientas) | Limitados: antigemFiles | Genera datos de prueba deterministas con una semilla: JSON, CSV o SQL, con tipos, rangos, relaciones y casos límite; guarda la semilla y la huella junto al resultado para regenerarlo exactamente y verificarlo. Híbrido y sin red. |
| [Theme Audit](../theme-audit/) | `theme-audit` | 1.0.0 | MCP (1 herramienta) | Limitados: antigemFiles | Auditoría offline de contraste WCAG de temas de AntiGem: calcula el ratio de cada par texto/fondo (interfaz, código, editor y terminal), marca fallos AA/AAA y propone un theme_update concreto para el tema claro y el oscuro. Solo lectura. |

## Mantenimiento con Quality Toolkit

Usa `quality-toolkit` (reemplazo unificado de plugin-doctor / skill-linter / mcp-health-check / mcp-schema-designer / plugin-upgrade-advisor):

- `doctor_validate`: revisa manifiestos, skills, índice, enlaces y límites de tamaño.
- `doctor_fix_index`: regenera `antigem-plugins.json` desde los `manifest.json` (dry-run por defecto).
- `doctor_generate_readme`: genera el README raíz en inglés y una copia en español en `docs/`, cada uno con una sola tabla y badges locales.
- `python3 scripts/generate_plugin_readmes.py`: genera/actualiza los `README.md` por plugin desde `manifest.json` + skills (usa `--check` en CI / para verificar).
- `doctor_unification_report`: reporta solapamientos/sugerencias de unificación (solo reporte, sin fusionar/borrar).
- `lint_skills`: lint de frontmatter/estructura/enlaces de skills.
- `mcp_health`: diagnostica salud del ecosistema MCP local (solo archivos/observaciones locales).

## Seguridad

Consulta [`SECURITY.md`](../SECURITY.md) para reporte de vulnerabilidades y guías de seguridad de plugins (sin secretos, mínimo privilegio, sin acciones destructivas silenciosas).

## Contribuir

Las contribuciones son bienvenidas.

1. Lee [`CONTRIBUTING.md`](../CONTRIBUTING.md) y [`SECURITY.md`](../SECURITY.md).
2. Agrega o actualiza la carpeta del plugin y su entrada en `antigem-plugins.json`.
3. Ejecuta `python3 scripts/validate_repo.py
python3 scripts/generate_plugin_readmes.py --check` (debe pasar).
4. Abre un PR con los IDs de plugins afectados y notas de prueba.

## Validación del repo (local / CI)

Ejecuta el validador del catálogo antes de abrir un PR:

```bash
python3 scripts/validate_repo.py
```

Comprueba esquema/duplicados de `antigem-plugins.json`, coherencia índice↔manifest, archivos requeridos (manifest/icon/worker declarado), lo básico de schemas de tools, sintaxis JS (`node --check`), frescura de READMEs por plugin, sincronía de tablas/badge en READMEs y enlaces de plugins. GitHub Actions también ejecuta `python3 scripts/smoke_test.py` en pushes/PRs a `main` (`.github/workflows/validate.yml`).

## Versionado

- La versión de cada plugin vive en su `manifest.json` (y se refleja en `antigem-plugins.json`).
- Los cambios del catálogo se registran en [`CHANGELOG.md`](../CHANGELOG.md). La validación/CI debe pasar antes de mergear.

## Límites por plugin

- Máximo 5000 archivos.
- Máximo 32 MiB por archivo y 128 MiB por plugin.
- Sube la versión en el `manifest.json` y en el índice al publicar cambios.
