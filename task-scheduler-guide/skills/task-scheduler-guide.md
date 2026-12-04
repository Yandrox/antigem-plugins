---
name: Guía de tareas programadas / Task scheduler guide
description: ES: Elige una forma viable de programar tareas en Android (cron en proot, Termux:Tasker, WorkManager, AlarmManager) según el caso real, con límites de Doze/batería/reinicio y una prueba de ejecución. Solo skills, sin red. EN: Pick a viable way to schedule tasks on Android (cron in proot, Termux:Tasker, WorkManager, AlarmManager) for the real case, with Doze/battery/reboot limits and an execution test. Skills only, no network.
---

# Guía de tareas programadas / Task scheduler guide

## ES

Esta skill **no tiene tools propias**: ayuda a elegir y verificar una programación que **sobreviva** al ciclo de vida de Android. En Android, `cron` casi nunca es la respuesta correcta: Doze, el ahorro de batería y el cierre de procesos matan trabajos "de servidor" que en Linux sí funcionarían.

**Regla de oro:** antes de proponer una solución, identifica **qué** debe ejecutarse, **cuándo** (hora exacta o ventana), **con qué frecuencia**, **si hace falta con pantalla apagada/reinicio** y **dónde vive** (script en proot/Termux, app Android, mini app). Luego entrega pasos de activación y una prueba real.

### Cuándo usarla

- El usuario pide "un cron" para un recordatorio, backup, sync o script en el teléfono.
- Una tarea programada funciona a veces y otras no (Doze, batería, reinicio, OEM agresivo).
- Hay que decidir entre exactitud de reloj (alarma) y eficiencia (trabajo diferible).
- Se quiere automatizar un script de Termux/proot desde Android.
- Se está diseñando una mini app/app Android y hay que elegir WorkManager o AlarmManager.

### Flujo de trabajo

1. **Clasifica el trabajo.** Pregunta y deja por escrito:
   - Disparador: hora exacta / intervalo / condición (red, carga, archivo).
   - Tolerancia: ¿puede retrasarse minutos/horas? ¿o debe sonar/ejecutarse a la hora?
   - Acción: notificación, script local, llamada de red, trabajo en BD/archivos.
   - Contexto: solo con app abierta, o también en segundo plano; ¿debe sobrevivir a reinicio?
   - Entorno: ¿existe Termux/Tasker? ¿es una app Android propia? ¿solo proot?
2. **Elige la opción con `opciones.md`.** No propongas `cron` por defecto. Usa la matriz: exacto → alarma; diferible → trabajo programado; script Termux → Termux:Tasker/Termux:API; proot puro → solo si la sesión permanece viva.
3. **Declara límites.** Indica explícitamente Doze, optimización de batería, permisos (notificaciones, alarmas exactas, ejecución en arranque), y restricciones del fabricante.
4. **Da pasos de activación concretos.** Incluye qué tocar en Ajustes (batería/sin restricciones, alarmas y recordatorios, inicio automático si aplica) y qué permiso o componente se necesita.
5. **Define una prueba.** Programa una ejecución a 2-5 minutos, verifica resultado visible (notificación, archivo con timestamp, log) y luego prueba con pantalla apagada/reinicio si el caso lo exige.
6. **Informa el riesgo residual.** Si la opción depende de OEM, sesión viva o permiso manual, dilo claro.

### Decisión rápida

| Necesitas | Opción viable | No uses |
| --- | --- | --- |
| Recordatorio/acción a hora exacta visible al usuario | `AlarmManager` (app) / alarma del sistema | `cron`, `WorkManager` para exactitud |
| Sync/backup/limpieza que puede retrasarse | `WorkManager` (app) | `AlarmManager` repetitivo |
| Ejecutar script Termux a una hora | `Termux:Tasker` + Tasker / `termux-job-scheduler` (limitado) | `crond` en proot esperando 24/7 |
| Tarea mientras la terminal/proot está abierta | `cron`/`sleep`/loop en sesión activa | Prometer que sobrevivirá al cierre |
| Tras reinicio | App con `RECEIVE_BOOT_COMPLETED` + reprogramar; o automatización con arranque | `cron` de proot sin proceso vivo |

### Reglas

- No prometas ejecución en segundo plano garantizada desde proot/una shell normal: Android puede matar el proceso.
- No uses `AlarmManager` para trabajo diferible ni `WorkManager` para alarmas de reloj exactas.
- Toda solución en segundo plano debe mencionar: optimización de batería, notificaciones (Android 13+), y permiso de alarmas exactas (Android 12+) cuando aplique.
- Para scripts, la prueba debe producir evidencia local (archivo/log/timestamp), no solo "debería ejecutarse".
- Si la respuesta depende de fabricante (Xiaomi/Huawei/Samsung etc.), marca el paso como "puede variar por OEM".
- No inventes soporte de Termux/Tasker en el dispositivo; confirma si están instalados.
- No programes acciones destructivas sin confirmación y sin una ejecución manual previa.

Lee `opciones.md` para la matriz detallada, plantillas de pasos y pruebas.

## EN

This skill **has no tools of its own**: it helps pick and verify a schedule that **survives** Android's lifecycle. On Android, `cron` is almost never the right answer: Doze, battery optimization and process killing break "server-like" jobs that would work on Linux.

**Golden rule:** before proposing a solution, identify **what** must run, **when** (exact time or window), **how often**, **whether it must run with screen off / after reboot**, and **where it lives** (proot/Termux script, Android app, mini app). Then provide activation steps and a real test.

### When to use it

- The user asks for "a cron job" for a reminder, backup, sync or phone script.
- A scheduled task works sometimes but not always (Doze, battery, reboot, aggressive OEM).
- You need to decide between clock accuracy (alarm) and efficiency (deferrable work).
- You want to automate a Termux/proot script from Android.
- You are designing a mini app/Android app and must choose WorkManager or AlarmManager.

### Workflow

1. **Classify the job.** Ask and write down:
   - Trigger: exact time / interval / condition (network, charging, file).
   - Tolerance: can it slip minutes/hours? or must it fire at the exact time?
   - Action: notification, local script, network call, DB/file work.
   - Context: only while app is open, or also in background; must survive reboot?
   - Environment: is Termux/Tasker available? is this a real Android app? only proot?
2. **Pick the option using `opciones.md`.** Do not default to `cron`. Use the matrix: exact → alarm; deferrable → scheduled work; Termux script → Termux:Tasker/termux-job-scheduler (limited); plain proot → only while the session stays alive.
3. **State limits.** Explicitly mention Doze, battery optimization, permissions (notifications, exact alarms, run at boot), and manufacturer restrictions.
4. **Give concrete activation steps.** Include Settings toggles (battery/unrestricted, alarms & reminders, auto-start when applicable) and the required permission/component.
5. **Define a test.** Schedule a run 2-5 minutes ahead, verify visible evidence (notification, timestamped file, log), then test with screen off/reboot when the case requires it.
6. **Report residual risk.** If the option depends on OEM behavior, a live session or a manual permission, say so clearly.

### Quick decision

| You need | Viable option | Do not use |
| --- | --- | --- |
| User-visible reminder/action at an exact time | `AlarmManager` (app) / system alarm | `cron`, `WorkManager` for exactness |
| Sync/backup/cleanup that can slip | `WorkManager` (app) | Repeating exact `AlarmManager` |
| Run a Termux script at a time | `Termux:Tasker` + Tasker / `termux-job-scheduler` (limited) | `crond` in proot expecting 24/7 uptime |
| Task while terminal/proot is open | `cron`/`sleep`/loop in an active session | Promise it survives closing |
| After reboot | App with `RECEIVE_BOOT_COMPLETED` + reschedule; or automation with boot start | proot `cron` with no live process |

### Rules

- Do not promise guaranteed background execution from proot/a normal shell: Android can kill the process.
- Do not use `AlarmManager` for deferrable work or `WorkManager` for exact clock alarms.
- Every background solution must mention: battery optimization, notifications (Android 13+), and exact-alarm permission (Android 12+) when applicable.
- For scripts, the test must produce local evidence (file/log/timestamp), not just "it should run".
- If the answer depends on manufacturer (Xiaomi/Huawei/Samsung etc.), mark the step as "may vary by OEM".
- Do not assume Termux/Tasker is installed; confirm it.
- Do not schedule destructive actions without confirmation and a prior manual run.

Read `opciones.md` for the detailed matrix, step templates and tests.
