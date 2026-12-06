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
| [Browser Flow Recorder](../browser-flow-recorder/) | `browser-flow-recorder` | 1.0.0 | Convierte acciones de browser_mcp en flujos reproducibles con aserciones, redacción de credenciales, comparación de capturas e informe bilingüe. Offline. |
| [Chart Craft](../chart-craft/) | `chart-craft` | 1.0.2 | Genera gráficos SVG offline para mini apps con ejes, tooltips accesibles y paletas de alto contraste; devuelve SVG en línea y data URI. |
| [Chrome API Compatibility](../chrome-api-compat/) | `chrome-api-compat` | 1.0.0 | Matriz bilingüe de las APIs chrome.* realmente implementadas en AntiGem (stubs y rechazos incluidos), plantillas de manifest.json mínimo y checklist para sustituir APIs de escritorio por equivalentes nativos. Solo skills, offline. |
| [Code Review Offline](../code-review-offline/) | `code-review-offline` | 1.0.0 | Revisión sistemática de código local antes del commit: checklists por lenguaje (JS/TS, Kotlin, Python, Dart), anti-patrones de móvil y refactors con antes/después e informe con severidad y archivo:línea. Sin red ni login. |
| [Color Palette Extractor](../color-palette-extractor/) | `color-palette-extractor` | 1.0.0 | Extrae la paleta dominante de una imagen local (PNG nativo; JPEG/WebP si el entorno los decodifica), agrupa colores, asigna roles primary/surface/accent, calcula contraste WCAG y genera tokens JSON/CSS con vista previa y backup. Híbrido, sin red. |
| [Config Backup & Diff](../config-backup-diff/) | `config-backup-diff` | 1.0.2 | Exporta y compara configuraciones locales (skills, MCP, temas y notas exportadas), muestra diferencias y restaura archivos de forma selectiva, sin red. |
| [CSV Workbench](../csv-workbench/) | `csv-workbench` | 1.0.0 | Limpia y transforma CSV/TSV locales con reglas declarativas: normaliza cabeceras, deduplica por clave, divide y combina columnas, filtra filas, convierte a JSON y muestra un diff antes de escribir. Híbrido, sin red. |
| [Font Subsetter](../font-subsetter/) | `font-subsetter` | 1.0.0 | Recetas offline en proot para reducir fuentes tipográficas con fontTools: subsetting por texto o por caracteres usados en un proyecto, salida WOFF2/WOFF/TTF y verificación de glifos faltantes. Solo skills, sin red. |
| [Git Conflict Mediator](../git-conflict-mediator/) | `git-conflict-mediator` | 1.0.0 | Mediador de conflictos de merge: clasifica el conflicto por tipo de archivo (código, JSON/YAML, Markdown, lockfiles), explica cada sección y propone una estrategia con pasos y verificación; nunca decide automáticamente ni hace push. Solo skills, sin red. |
| [Git Hygiene](../git-hygiene/) | `git-hygiene` | 1.0.0 | Conventional Commits con scopes del repo, decisión de patch/minor/major, checklist de merge (tests, versión en dos sitios, índice actualizado) y detección de commits que mezclan responsabilidades, con generación de CHANGELOG.md desde git log. Solo skills, sin red. |
| [Image Metadata Scrubber](../image-metadata-scrubber/) | `image-metadata-scrubber` | 1.0.0 | Detecta y elimina metadatos privados de JPEG y PNG locales (EXIF, GPS, XMP, IPTC, tEXt, eXIf) sin red. Inspecciona, guarda copia del original, escribe una imagen limpia y verifica el resultado. Híbrido y offline. |
| [Image Pipeline](../image-pipeline/) | `image-pipeline` | 1.0.0 | Recetas locales en proot con ImageMagick y ffmpeg para redimensionar, recortar, convertir, comprimir y generar variantes thumbnail/hero/social; comprueba dimensiones y tamaño antes y después y conserva el original. Solo skills, sin red. |
| [JSON Pointer Editor](../json-pointer-editor/) | `json-pointer-editor` | 1.0.0 | Edita un JSON local con JSON Pointer (RFC 6901): get, list, test, set, add y remove con diff antes de escribir, backup .bak opcional y dry_run por defecto. Híbrido, sin red. |
| [JSON Schema From Samples](../json-schema-from-samples/) | `json-schema-from-samples` | 1.0.0 | Infiere un JSON Schema Draft 2020-12 de muestras JSON locales: tipos, obligatorios frente a opcionales, enums, formatos y conflictos de tipo, con título y descripción bilingües; permite verificar las muestras. Híbrido, sin red. |
| [License Audit](../license-audit/) | `license-audit` | 1.0.0 | Auditoría offline de licencias antes de publicar: recorre carpetas locales, lee package.json, LICENSE y cabeceras, detecta copyleft incompatible con MIT, licencias ausentes y snippets sin atribución, y genera THIRD_PARTY_NOTICES.md. |
| [Local Assets Lab](../local-assets-lab/) | `local-assets-lab` | 1.1.0 | Genera fondos, iconos, stickers y paletas SVG sin conexión. |
| [Markdown Link Checker](../markdown-link-checker/) | `markdown-link-checker` | 1.0.0 | Recorre archivos Markdown locales y avisa de enlaces relativos, imágenes y anclas rotas, mayúsculas incorrectas y destinos inexistentes, con ruta y línea. Híbrido, offline y sin red. |
| [MCP Health Check](../mcp-health-check/) | `mcp-health-check` | 1.0.0 | Diagnóstico offline de la salud del ecosistema MCP de AntiGem: inventario de plugins instalados y borradores, conteo de tools y skills, duplicados, workers ausentes, deriva de versiones, tamaño de storage y observaciones de servidores declinados o lentos. Solo lectura. |
| [MCP Schema Designer](../mcp-schema-designer/) | `mcp-schema-designer` | 1.0.0 | Skill para diseñar y revisar esquemas de tools MCP: nombres coherentes, descripciones bilingües, tipos y rangos, exclusión mutua, defaults seguros, ejemplos y tabla de errores. Complementa a plugin-doctor, que valida el resultado. |
| [MiniApp Preflight](../miniapp-preflight/) | `miniapp-preflight` | 1.0.0 | Checklist bilingüe antes de firmar o instalar mini apps: manifest, permisos, AntiGem.*, bundle, consola, captura y clave; informe ✅/⚠️/❌. Solo skills, offline. |
| [MiniApp Test Runner](../miniapp-test-runner/) | `miniapp-test-runner` | 1.1.4 | Graba, repite, compara e informa pruebas de mini apps sin servicios externos. |
| [Notes Bridge](../notes-bridge/) | `notes-bridge` | 1.0.0 | Exporta e importa notas y listas de notes_mcp a Markdown local con frontmatter, búsqueda full-text y deduplicación; prepara un plan para aplicar con notes_update. Híbrido y offline. |
| [OCR Offline Recipe](../ocr-offline-recipe/) | `ocr-offline-recipe` | 1.0.0 | Receta local en proot para extraer texto de imágenes y PDFs escaneados con Tesseract: idiomas, preprocesado con ImageMagick/ffmpeg, salida TXT/TSV/JSON con coordenadas y verificación. Avisa si falta el idioma. Solo skills, sin red. |
| [Offline Subs](../offline-subs/) | `offline-subs` | 1.0.1 | Genera SRT/VTT desde guiones, alinea subtítulos con la duración real del vídeo y crea estilos listos para Shorts, Reels y YouTube, sin red. |
| [PDF Toolkit](../pdf-toolkit/) | `pdf-toolkit` | 1.0.0 | Recetas offline en proot para dividir, unir, comprimir, rotar y extraer texto o imágenes de PDF con qpdf, poppler y ghostscript, verificando el número de páginas antes y después. Solo skills, sin red. |
| [Plugin Doctor](../plugin-doctor/) | `plugin-doctor` | 1.3.0 | Valida y repara repositorios de plugins de AntiGem; genera un README raíz en inglés y una copia en español en docs/, cada uno con una sola tabla y badges SVG locales. |
| [Plugin Upgrade Advisor](../plugin-upgrade-advisor/) | `plugin-upgrade-advisor` | 1.0.0 | Compara el inventario local con el índice del repo, lee changelogs del git log, clasifica el riesgo de cada salto de versión y propone un orden seguro de actualización. Solo skills, offline. |
| [Prompt Regression](../prompt-regression/) | `prompt-regression` | 1.0.2 | Detecta deriva en las skills guardando casos entrada→salida con aserciones de formato, idioma, herramienta y longitud. |
| [REA Playbook](../rea-playbook/) | `rea-playbook` | 1.0.1 | Árbol de decisión para usar REA bien: qué herramienta elegir según el artefacto, argumentos típicos y cómo leer el resultado, con resumen primero y detalle después. No duplica REA |
| [Refactor Playbook](../refactor-playbook/) | `refactor-playbook` | 1.0.0 | Libro de jugadas para refactorings seguros y atómicos: extraer función, renombrar, inlinear, simplificar condicionales e introducir constantes, con pasos, riesgos y verificación con tests o búsqueda local. Solo skills, sin red. |
| [Regex Workbench](../regex-workbench/) | `regex-workbench` | 1.0.0 | Prueba y explica expresiones regulares con español y Unicode sin salir de la app: tokens, casos de prueba, falsos positivos, riesgo de backtracking y conversiones JS/PCRE/POSIX. |
| [Screenshot Annotator](../screenshot-annotator/) | `screenshot-annotator` | 1.0.0 | Anota capturas sin modificarlas: genera un overlay SVG con flechas, rectángulos, números y texto, un visor HTML sin dependencias que muestra original y capa, y un informe Markdown bilingüe para bugs. Híbrido y offline. |
| [Secret Scanner](../secret-scanner/) | `secret-scanner` | 1.0.0 | Escáner offline de secretos antes de publicar: detecta claves OpenAI, Google, GitHub, AWS, JWTs, tokens y contraseñas en claro, ignora lockfiles y ejemplos, y emite un informe con ruta:línea, confianza, entradas de .gitignore y pasos de rotación. Nunca modifica archivos. |
| [Session Handoff](../session-handoff/) | `session-handoff` | 1.0.0 | Genera un bloque Markdown portable y conciso para continuar una sesión en otro agente (OpenCode, Jarvis, Claude Code, Codex): objetivo, decisiones, trabajo completado, bloqueos, estado del repo, rutas relevantes, pendientes y siguiente paso. Offline, sin ejecutar acciones ni exponer secretos. |
| [Skill Linter](../skill-linter/) | `skill-linter` | 1.0.0 | Linter offline de contenido de skills de AntiGem: valida frontmatter, exige secciones ES/EN, comprueba referencias a archivos de detalle y enlaces, mide longitud y avisa de posibles instrucciones inyectadas. Complementa a plugin-doctor, que revisa la estructura. Solo lectura. |
| [Snippet Forge](../snippet-forge/) | `snippet-forge` | 1.0.0 | Biblioteca offline de snippets con variables {{nombre:valor}}, etiquetas por lenguaje, búsqueda y renderizado determinista; exporta a Markdown. Híbrido y sin red. |
| [Sprite Sheet Cutter](../sprite-sheet-cutter/) | `sprite-sheet-cutter` | 1.0.0 | Corta un sprite sheet PNG/JPEG/WebP local con una rejilla o un mapa de celdas: valida dimensiones y límites, genera un JSON con nombre, rect y duración y deja las recetas ffmpeg para extraer cada frame. Híbrido, sin red. |
| [SQL Sandbox](../sql-sandbox/) | `sql-sandbox` | 1.0.0 | Receta local para bases SQLite: apertura en solo lectura, `EXPLAIN QUERY PLAN`, integridad, transacciones con rollback y exportación CSV/JSON, con copia y comprobaciones antes de escribir. Solo skills, sin red. |
| [Storage Cleaner](../storage-cleaner/) | `storage-cleaner` | 1.1.1 | Escanea duplicados, archivos grandes y restos de proyectos; genera un plan y un informe sin borrar nada. |
| [Task Scheduler Guide](../task-scheduler-guide/) | `task-scheduler-guide` | 1.0.0 | Guía offline para programar tareas en Android: compara cron en proot, Termux:Tasker, WorkManager y AlarmManager con límites de Doze/batería/reinicio, pasos de activación y una prueba real. Solo skills, sin red. |
| [Test Fixture Forge](../test-fixture-forge/) | `test-fixture-forge` | 1.0.0 | Genera datos de prueba deterministas con una semilla: JSON, CSV o SQL, con tipos, rangos, relaciones y casos límite; guarda la semilla y la huella SHA-256 en una receta para regenerar y verificar el fixture exacto. Híbrido, sin red. |
| [Theme Audit](../theme-audit/) | `theme-audit` | 1.0.0 | Auditoría offline de contraste WCAG de temas de AntiGem: calcula el ratio de cada par texto/fondo (interfaz, código, editor y terminal), marca fallos AA/AAA y propone un theme_update concreto para el tema claro y el oscuro. Solo lectura. |
| [Trace Translator](../trace-translator/) | `trace-translator` | 1.0.0 | Normaliza stack traces de Java, Kotlin, Dart y JS: agrupa frames repetidos, marca los del proyecto, separa causa raíz de síntoma, traduce mensajes comunes y propone siguientes pasos. Sin red ni servicios externos. |
| [Viral Script Lab](../viral-script-lab/) | `viral-script-lab` | 1.0.2 | Analiza guiones cortos (gancho, cortes, ritmo, 3 actos y CTA) y genera títulos y hashtags sin servicios externos. |
| [ZIP Archive Explorer](../zip-archive-explorer/) | `zip-archive-explorer` | 1.0.0 | Inspecciona ZIP, TAR y TAR.GZ locales sin extraerlos: lista rutas, tamaños y fechas, detecta path traversal, rutas absolutas, symlinks y cifrado, y propone comandos seguros de extracción con control de sobrescritura. Híbrido y offline. |
| [CI Bridge](../ci-bridge-mcp/) | `ci-bridge-mcp` | 1.0.0 | Orquesta pipelines CI/CD (GitHub Actions/GitLab CI) generando comandos/API requests seguros, tracking y descarga de artefactos; sin ejecutar ni exponer tokens. |
| [Dependency Resolver](../dependency-resolver-mcp/) | `dependency-resolver-mcp` | 1.0.0 | Verifica dependencias de plugins/mini apps de AntiGem (manifest, permisos, binarios, versiones, conflictos) y sugiere instalación segura. |
| [Handoff MCP](../handoff-mcp/) | `handoff-mcp` | 1.0.0 | Empaqueta y migra sesiones/proyectos entre el teléfono y un servidor remoto (VPS) con comandos rsync/ssh seguros, manifiestos y tracking. |
| [Plugin Profiler](../plugin-profiler-mcp/) | `plugin-profiler-mcp` | 1.0.0 | Audita plugins de AntiGem (permisos, red, rutas sensibles, APIs peligrosas) y perfila su huella/CPU por muestreo; genera informe Markdown. |
| [Resource Governor](../resource-governor-mcp/) | `resource-governor-mcp` | 1.1.0 | Monitoriza CPU, memoria y batería y gestiona límites/políticas para procesos lanzados por el agente; muestrea CPU% por delta y genera comandos seguros (nice/cpulimit/kill). |

## Mantenimiento con Plugin Doctor

- `doctor_validate`: revisa manifiestos, skills, índice, enlaces y límites de tamaño.
- `doctor_fix_index`: regenera `antigem-plugins.json` desde los `manifest.json`.
- `doctor_generate_readme`: genera el README raíz en inglés y una copia en español en `docs/`, cada uno con una sola tabla y badges locales.

## Límites por plugin

- Máximo 5000 archivos.
- Máximo 32 MiB por archivo y 128 MiB por plugin.
- Sube la versión en el `manifest.json` y en el índice al publicar cambios.
