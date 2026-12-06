![PLUGINS: 55](../assets/badges/plugins.svg) ![MODE: 100% OFFLINE](../assets/badges/offline.svg) ![PLATFORM: ANTIGEM](../assets/badges/antigem.svg) ![LANG: ES · EN](../assets/badges/lang.svg) ![INSTALL: Yandrox/antigem-plugins](../assets/badges/install.svg)

[Leer el README en inglés](../README.md)

# Plugins comunitarios para AntiGem

Repositorio público con plugins y skills para AntiGem. Todo funciona offline: JavaScript incluido en cada plugin, sin CDNs ni servicios remotos.

## Instalar

En AntiGem: **Ajustes → Custom AntiGem Plugins → Repositories** y añade `Yandrox/antigem-plugins`.

## Plugins

| Plugin | ID | Versión | Descripción |
| --- | --- | --- | --- |
| [A11y Audit](../a11y-audit/) | `a11y-audit` | 1.0.2 | Audita accesibilidad de mini apps y WebViews: contraste, zonas táctiles, ARIA, alt, foco y nombres; genera informe y correcciones. |
| [Android Access Guide](../android-access-guide/) | `android-access-guide` | 1.0.0 | Detecta el modo de acceso shell (ADB, Shizuku, root o ninguno), explica el riesgo y genera el comando exacto con pasos de activación. Solo skills, offline. |
| [API Contract Checker](../api-contract-checker/) | `api-contract-checker` | 1.0.0 | Detecta deriva entre contratos OpenAPI/Swagger/JSON Schema locales y el código: compara versiones, extrae rutas y campos y genera un informe Markdown, sin llamar a la API. Híbrido y offline. |
| [APK Recon](../apk-recon/) | `apk-recon` | 1.0.0 | Checklist guiado de reconocimiento de un APK local con REA: manifiesto, permisos peligrosos, componentes exportados, firma, ABIs nativos y strings sospechosos, con informe Markdown ordenado por riesgo. |
| [Bot Forge](../bot-forge/) | `bot-forge` | 1.0.2 | Kit offline para diseñar, generar, auditar y documentar bots de Telegram y Discord. No envía mensajes ni usa tokens. |
| [Chrome API Compatibility](../chrome-api-compat/) | `chrome-api-compat` | 1.0.0 | Matriz bilingüe de las APIs chrome.* realmente implementadas en AntiGem (stubs y rechazos incluidos), plantillas de manifest.json mínimo y checklist para sustituir APIs de escritorio por equivalentes nativos. Solo skills, offline. |
| [Code Review Offline](../code-review-offline/) | `code-review-offline` | 1.0.0 | Revisión sistemática de código local antes del commit: checklists por lenguaje (JS/TS, Kotlin, Python, Dart), anti-patrones de móvil y refactors con antes/después e informe con severidad y archivo:línea. Sin red ni login. |
| [Config Backup & Diff](../config-backup-diff/) | `config-backup-diff` | 1.0.2 | Exporta y compara configuraciones locales (skills, MCP, temas y notas exportadas), muestra diferencias y restaura archivos de forma selectiva, sin red. |
| [CSV Workbench](../csv-workbench/) | `csv-workbench` | 1.0.0 | Limpia y transforma CSV/TSV locales con reglas declarativas: normaliza cabeceras, deduplica por clave, divide y combina columnas, filtra filas, convierte a JSON y muestra un diff antes de escribir. Híbrido, sin red. |
| [Font Subsetter](../font-subsetter/) | `font-subsetter` | 1.0.0 | Recetas offline en proot para reducir fuentes tipográficas con fontTools: subsetting por texto o por caracteres usados en un proyecto, salida WOFF2/WOFF/TTF y verificación de glifos faltantes. Solo skills, sin red. |
| [Git Conflict Mediator](../git-conflict-mediator/) | `git-conflict-mediator` | 1.0.0 | Mediador de conflictos de merge: clasifica el conflicto por tipo de archivo (código, JSON/YAML, Markdown, lockfiles), explica cada sección y propone una estrategia con pasos y verificación; nunca decide automáticamente ni hace push. Solo skills, sin red. |
| [JSON Pointer Editor](../json-pointer-editor/) | `json-pointer-editor` | 1.0.0 | Edita un JSON local con JSON Pointer (RFC 6901): get, list, test, set, add y remove con diff antes de escribir, backup .bak opcional y dry_run por defecto. Híbrido, sin red. |
| [JSON Schema From Samples](../json-schema-from-samples/) | `json-schema-from-samples` | 1.0.0 | Infiere un JSON Schema Draft 2020-12 de muestras JSON locales: tipos, obligatorios frente a opcionales, enums, formatos y conflictos de tipo, con título y descripción bilingües; permite verificar las muestras. Híbrido, sin red. |
| [JSON Toolkit](../json-toolkit/) | `json-toolkit` | 1.0.0 | Kit offline unificado para JSON: edita JSON local por JSON Pointer (RFC 6901) con diff/backup/dry_run e infiere/verifica JSON Schema desde muestras. Unifica json-pointer-editor y json-schema-from-samples. |
| [License Audit](../license-audit/) | `license-audit` | 1.0.0 | Auditoría offline de licencias antes de publicar: recorre carpetas locales, lee package.json, LICENSE y cabeceras, detecta copyleft incompatible con MIT, licencias ausentes y snippets sin atribución, y genera THIRD_PARTY_NOTICES.md. |
| [Markdown Link Checker](../markdown-link-checker/) | `markdown-link-checker` | 1.0.0 | Recorre archivos Markdown locales y avisa de enlaces relativos, imágenes y anclas rotas, mayúsculas incorrectas y destinos inexistentes, con ruta y línea. Híbrido, offline y sin red. |
| [MiniApp Preflight](../miniapp-preflight/) | `miniapp-preflight` | 1.0.0 | Checklist bilingüe antes de firmar o instalar mini apps: manifest, permisos, AntiGem.*, bundle, consola, captura y clave; informe ✅/⚠️/❌. Solo skills, offline. |
| [MiniApp Test Runner](../miniapp-test-runner/) | `miniapp-test-runner` | 1.1.4 | Graba, repite, compara e informa pruebas de mini apps sin servicios externos. |
| [UI Test Toolkit](../ui-test-toolkit/) | `ui-test-toolkit` | 1.0.0 | Kit offline unificado de pruebas UI: flujos browser_mcp con aserciones, redacción y reportes, más tests de mini apps con capturas y aserciones DOM. Unifica browser-flow-recorder y miniapp-test-runner. |
| [Notes Bridge](../notes-bridge/) | `notes-bridge` | 1.0.0 | Exporta e importa notas y listas de notes_mcp a Markdown local con frontmatter, búsqueda full-text y deduplicación; prepara un plan para aplicar con notes_update. Híbrido y offline. |
| [OCR Offline Recipe](../ocr-offline-recipe/) | `ocr-offline-recipe` | 1.0.0 | Receta local en proot para extraer texto de imágenes y PDFs escaneados con Tesseract: idiomas, preprocesado con ImageMagick/ffmpeg, salida TXT/TSV/JSON con coordenadas y verificación. Avisa si falta el idioma. Solo skills, sin red. |
| [Offline Subs](../offline-subs/) | `offline-subs` | 1.0.1 | Genera SRT/VTT desde guiones, alinea subtítulos con la duración real del vídeo y crea estilos listos para Shorts, Reels y YouTube, sin red. |
| [PDF Toolkit](../pdf-toolkit/) | `pdf-toolkit` | 1.0.0 | Recetas offline en proot para dividir, unir, comprimir, rotar y extraer texto o imágenes de PDF con qpdf, poppler y ghostscript, verificando el número de páginas antes y después. Solo skills, sin red. |
| [Prompt Regression](../prompt-regression/) | `prompt-regression` | 1.0.2 | Detecta deriva en las skills guardando casos entrada→salida con aserciones de formato, idioma, herramienta y longitud. |
| [REA Playbook](../rea-playbook/) | `rea-playbook` | 1.0.1 | Árbol de decisión para usar REA bien: qué herramienta elegir según el artefacto, argumentos típicos y cómo leer el resultado, con resumen primero y detalle después. No duplica REA |
| [Data Workbench](../data-workbench/) | `data-workbench` | 1.0.0 | Kit offline unificado de datos/texto: inspecciona/transforma CSV/TSV con reglas declarativas y explica/prueba regex (JS/PCRE) con casos y riesgos. Unifica csv-workbench y regex-workbench. |
| [Refactor Playbook](../refactor-playbook/) | `refactor-playbook` | 1.0.0 | Libro de jugadas para refactorings seguros y atómicos: extraer función, renombrar, inlinear, simplificar condicionales e introducir constantes, con pasos, riesgos y verificación con tests o búsqueda local. Solo skills, sin red. |
| [Quality Toolkit](../quality-toolkit/) | `quality-toolkit` | 1.0.0 | Kit offline unificado de calidad: valida/repara repos de plugins (manifest/skills/índice/READMEs/badges), reporta solapamientos/sugerencias de unificación (solo reporte), lint de skills, diagnóstico de salud MCP local e incluye guías de upgrade/diseño de schemas MCP. Unifica plugin-doctor, plugin-upgrade-advisor, mcp-health-check, skill-linter y mcp-schema-designer. |
| [Regex Workbench](../regex-workbench/) | `regex-workbench` | 1.0.0 | Prueba y explica expresiones regulares con español y Unicode sin salir de la app: tokens, casos de prueba, falsos positivos, riesgo de backtracking y conversiones JS/PCRE/POSIX. |
| [Secret Scanner](../secret-scanner/) | `secret-scanner` | 1.0.0 | Escáner offline de secretos antes de publicar: detecta claves OpenAI, Google, GitHub, AWS, JWTs, tokens y contraseñas en claro, ignora lockfiles y ejemplos, y emite un informe con ruta:línea, confianza, entradas de .gitignore y pasos de rotación. Nunca modifica archivos. |
| [Session Handoff](../session-handoff/) | `session-handoff` | 1.0.0 | Genera un bloque Markdown portable y conciso para continuar una sesión en otro agente (OpenCode, Jarvis, Claude Code, Codex): objetivo, decisiones, trabajo completado, bloqueos, estado del repo, rutas relevantes, pendientes y siguiente paso. Offline, sin ejecutar acciones ni exponer secretos. |
| [Snippet Forge](../snippet-forge/) | `snippet-forge` | 1.0.0 | Biblioteca offline de snippets con variables {{nombre:valor}}, etiquetas por lenguaje, búsqueda y renderizado determinista; exporta a Markdown. Híbrido y sin red. |
| [SQL Sandbox](../sql-sandbox/) | `sql-sandbox` | 1.0.0 | Receta local para bases SQLite: apertura en solo lectura, `EXPLAIN QUERY PLAN`, integridad, transacciones con rollback y exportación CSV/JSON, con copia y comprobaciones antes de escribir. Solo skills, sin red. |
| [Task Scheduler Guide](../task-scheduler-guide/) | `task-scheduler-guide` | 1.0.0 | Guía offline para programar tareas en Android: compara cron en proot, Termux:Tasker, WorkManager y AlarmManager con límites de Doze/batería/reinicio, pasos de activación y una prueba real. Solo skills, sin red. |
| [Test Fixture Forge](../test-fixture-forge/) | `test-fixture-forge` | 1.0.0 | Genera datos de prueba deterministas con una semilla: JSON, CSV o SQL, con tipos, rangos, relaciones y casos límite; guarda la semilla y la huella SHA-256 en una receta para regenerar y verificar el fixture exacto. Híbrido, sin red. |
| [Theme Audit](../theme-audit/) | `theme-audit` | 1.0.0 | Auditoría offline de contraste WCAG de temas de AntiGem: calcula el ratio de cada par texto/fondo (interfaz, código, editor y terminal), marca fallos AA/AAA y propone un theme_update concreto para el tema claro y el oscuro. Solo lectura. |
| [Shortform Content Toolkit](../shortform-content-toolkit/) | `shortform-content-toolkit` | 1.0.0 | Kit offline unificado de contenido short-form: genera/alinea/estiliza subtítulos (SRT/VTT) y analiza/varía guiones virales con ganchos, ritmo y CTA. Unifica offline-subs y viral-script-lab. |
| [CI Bridge](../ci-bridge-mcp/) | `ci-bridge-mcp` | 1.0.0 | Orquesta pipelines CI/CD (GitHub Actions/GitLab CI) generando comandos/API requests seguros, tracking y descarga de artefactos; sin ejecutar ni exponer tokens. |
| [Code Audit Toolkit](../code-audit-toolkit/) | `code-audit-toolkit` | 1.0.0 | Kit offline unificado de auditoría de código: escaneo de secretos, auditoría de licencias, checklists de code review y traducción/normalización de stack traces. Unifica secret-scanner, license-audit, code-review-offline y trace-translator. |
| [Dependency Resolver](../dependency-resolver-mcp/) | `dependency-resolver-mcp` | 1.0.0 | Verifica dependencias de plugins/mini apps de AntiGem (manifest, permisos, binarios, versiones, conflictos) y sugiere instalación segura. |
| [File & Media Toolkit](../file-media-toolkit/) | `file-media-toolkit` | 1.0.0 | Kit offline unificado de archivos/media: inspecciona/planifica/reporta ZIP/TAR/TAR.GZ de forma segura e incluye recetas proot locales para PDF, OCR offline y subsetting de fuentes. Unifica zip-archive-explorer, pdf-toolkit, ocr-offline-recipe y font-subsetter. |
| [Handoff MCP](../handoff-mcp/) | `handoff-mcp` | 1.0.0 | Empaqueta y migra sesiones/proyectos entre el teléfono y un servidor remoto (VPS) con comandos rsync/ssh seguros, manifiestos y tracking. |
| [Plugin Profiler](../plugin-profiler-mcp/) | `plugin-profiler-mcp` | 1.0.0 | Audita plugins de AntiGem (permisos, red, rutas sensibles, APIs peligrosas) y perfila su huella/CPU por muestreo; genera informe Markdown. |
| [Resource Governor](../resource-governor-mcp/) | `resource-governor-mcp` | 1.1.0 | Monitoriza CPU, memoria y batería y gestiona límites/políticas para procesos lanzados por el agente; muestrea CPU% por delta y genera comandos seguros (nice/cpulimit/kill). |

## Mantenimiento con Quality Toolkit

Usa `quality-toolkit` (reemplazo unificado de plugin-doctor / skill-linter / mcp-health-check / mcp-schema-designer / plugin-upgrade-advisor):

- `doctor_validate`: revisa manifiestos, skills, índice, enlaces y límites de tamaño.
- `doctor_fix_index`: regenera `antigem-plugins.json` desde los `manifest.json` (dry-run por defecto).
- `doctor_generate_readme`: genera el README raíz en inglés y una copia en español en `docs/`, cada uno con una sola tabla y badges locales.
- `doctor_unification_report`: reporta solapamientos/sugerencias de unificación (solo reporte, sin fusionar/borrar).
- `lint_skills`: lint de frontmatter/estructura/enlaces de skills.
- `mcp_health`: diagnostica salud del ecosistema MCP local (solo archivos/observaciones locales).

## Límites por plugin

- Máximo 5000 archivos.
- Máximo 32 MiB por archivo y 128 MiB por plugin.
- Sube la versión en el `manifest.json` y en el índice al publicar cambios.
