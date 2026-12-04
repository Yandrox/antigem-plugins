# Opciones y límites / Options and limits

## ES

Usa esta matriz para elegir la opción menos frágil. La pregunta clave no es "¿hay cron?" sino "¿Android permitirá que esto siga vivo cuando no lo estás mirando?".

### Matriz

| Opción | Cuándo sirve | Precisión | Sobrevive pantalla apagada / Doze | Sobrevive reinicio | Requisitos / límites | Prueba mínima |
| --- | --- | --- | --- | --- | --- | --- |
| `cron` / `crond` en proot o shell normal | Solo mientras la sesión está abierta y en primer plano; tareas manuales cortas. | Buena mientras vive el proceso. | **No fiable.** Android puede matar proot/terminal. | No. | El proceso debe seguir vivo; sin garantía de despertar. | Crea un cron a 2 minutos que escriba `date >> ~/cron-test.log`; comprueba y luego repite con pantalla apagada (espera fallo). |
| `sleep`/loop en sesión activa | Espera corta durante una sesión que no vas a cerrar. | Buena. | No fiable. | No. | Mantener terminal abierta; consumo de batería. | `date > ~/loop.txt; sleep 120; date >> ~/loop.txt`. |
| `Termux:Tasker` + Tasker | Ejecutar un script de Termux/Termux:API a una hora o evento Android. | Depende de Tasker/perfil; buena para automatizaciones personales. | Mejor que proot puro, pero sujeto a batería/OEM. | Sí, si Tasker se inicia y tiene permisos. | Instalar Termux + Termux:Tasker (+ Tasker). Otorgar "Ejecutar comandos en entorno Termux", desactivar optimización de batería para Termux/Tasker, permitir inicio automático según OEM. | Perfil de hora +2 min que ejecute `echo "$(date)" >> ~/tasker-test.log`; verificar archivo; repetir tras reinicio si aplica. |
| `termux-job-scheduler` (Termux:API) | Trabajo periódico no exacto en Termux (cuando está disponible). | **No exacta**; ventana del sistema. | Sujeto a Doze/batería. | Puede requerir reprogramación. | Termux:API instalado; Android decide la ventana. No para alarmas. | Programa cada 15 min/tarea de prueba y confirma creación; valida ejecución observando archivo/log. |
| `WorkManager` (app Android propia / mini app nativa) | Sync, upload, backup, limpieza, trabajos diferibles con restricciones (red/carga). | **No exacta**; el sistema agrupa ejecuciones. | Sí, dentro de las políticas del sistema. | Sí (trabajo persistido). | App propia; para usuarios, canal de notificación si es foreground; respetar Doze. No usar para hora exacta. | Encola trabajo one-time con delay de 5 min y salida en log/archivo/notificación; prueba con red apagada/encendida si hay constraints. |
| `AlarmManager` (app Android propia) | Recordatorios, alarmas, acción a hora exacta. | Exacta cuando se usa API exacta y permiso concedido. | Sí, pero con límites de Doze/modo inactivo; usar APIs correctas. | Solo si reprogramas al arranque (`RECEIVE_BOOT_COMPLETED`). | `SCHEDULE_EXACT_ALARM` / permiso de alarmas y recordatorios en Android 12+; notificación visible; cuidado con repetición frecuente. | Programa alarma a 2-3 min, muestra notificación y registra timestamp; prueba con pantalla apagada y tras reinicio (si implementado). |
| Alarma/reloj del sistema | Recordatorio humano simple. | Exacta. | Sí. | Sí. | No ejecuta scripts personalizados; solo UI del sistema. | Crear alarma manual y confirmar sonido/notificación. |

### Plantillas

#### A) "Quiero cron para un script" (realidad)

Respuesta recomendada:

1. **Si la sesión proot/terminal estará abierta:** puedes usar `crond` o un loop, pero es frágil.
2. **Si debe ejecutarse aunque no estés mirando:** no uses `cron` de proot. Usa `Termux:Tasker` (script Termux) o una app con `WorkManager`/`AlarmManager` según exactitud.
3. **Prueba:**

```bash
mkdir -p ~/logs
date '+%Y-%m-%d %H:%M:%S %Z start' >> ~/logs/job-test.log
# ...comando real...
date '+%Y-%m-%d %H:%M:%S %Z end' >> ~/logs/job-test.log
```

Programa la llamada a ese script y verifica el log.

#### B) Script Termux con Tasker

1. Instala Termux y Termux:Tasker; concede permiso para ejecutar comandos.
2. Coloca el script en `~/.termux/tasker/` y hazlo ejecutable: `chmod +x ~/.termux/tasker/mi-job.sh`.
3. En Tasker crea perfil Time → tarea Plugin Termux:Tasker → nombre del script.
4. Desactiva optimización de batería para Termux y Tasker (Ajustes de batería / Sin restricciones; puede variar por OEM).
5. Prueba con hora +2 min; confirma `~/logs/job-test.log`.

#### C) App Android: elegir API

- **Exacto (recordatorio/medicación/tarea a hora):** `AlarmManager` + notificación; si es exacto, pedir/dirigir a permiso de alarmas exactas; reprogramar en boot.
- **Diferible (sync, limpieza, respaldo):** `WorkManager` con constraints (`NetworkType`, `Charging`, etc.).
- **Trabajo largo visible:** Foreground Service con notificación, solo cuando el usuario lo espera.

#### D) Prueba de resistencia

Pasa esta lista antes de dar por buena una automatización:

- [ ] Ejecución manual del script/comando funciona.
- [ ] Ejecución programada a 2-5 minutos funciona.
- [ ] Con pantalla apagada funciona (si aplica).
- [ ] Tras forzar cierre de la app/terminal el comportamiento es el esperado (normalmente NO para proot).
- [ ] Tras reinicio se reprograma/ejecuta (si aplica).
- [ ] El resultado deja evidencia: notificación, log, archivo o timestamp.
- [ ] No hay acción destructiva sin confirmación.

### Límites de Android que debes mencionar

- **Doze / App Standby:** aplaza trabajos y red cuando el equipo está inactivo.
- **Optimización de batería:** puede impedir ejecuciones en segundo plano; el usuario debe excluir la app si el caso lo requiere.
- **Alarmas exactas (Android 12+):** permiso especial; no asumido.
- **Notificaciones (Android 13+):** permiso de runtime para mostrar resultado visible.
- **Restricciones OEM:** Xiaomi/Huawei/Samsung/OnePlus pueden requerir "Inicio automático" o quitar restricciones adicionales.
- **Reinicio:** alarmas/trabajos en memoria se pierden salvo persistencia/reprogramación.
- **proot no es un servicio Android:** no recibe garantías de ciclo de vida.

### Antipatrones

- "Pon esto en crontab" sin preguntar si la sesión seguirá viva.
- Usar un loop cada minuto para un recordatorio exacto.
- Prometer que WorkManager dispara a una hora exacta.
- No dejar evidencia de ejecución.
- Pedir desactivar toda la optimización de batería sin explicar el coste.

## EN

Use this matrix to pick the least fragile option. The key question is not "is there cron?" but "will Android keep this alive when you're not looking?"

### Matrix

| Option | Good for | Accuracy | Survives screen off / Doze | Survives reboot | Requirements / limits | Minimal test |
| --- | --- | --- | --- | --- | --- | --- |
| `cron` / `crond` in proot or plain shell | Only while the session is open and foreground; short manual tasks. | Good while the process lives. | **Unreliable.** Android may kill proot/terminal. | No. | Process must stay alive; no wake guarantee. | Create a 2-minute cron that writes `date >> ~/cron-test.log`; check it, then repeat with screen off (expect failure). |
| `sleep`/loop in an active session | Short wait during a session you will keep open. | Good. | Unreliable. | No. | Keep terminal open; battery cost. | `date > ~/loop.txt; sleep 120; date >> ~/loop.txt`. |
| `Termux:Tasker` + Tasker | Run a Termux/Termux:API script at an Android time/event. | Depends on Tasker/profile; good for personal automations. | Better than plain proot, but still subject to battery/OEM. | Yes, if Tasker starts and has permissions. | Install Termux + Termux:Tasker (+ Tasker). Grant "Run commands in Termux environment", disable battery optimization for Termux/Tasker, allow auto-start per OEM. | Time profile +2 min running `echo "$(date)" >> ~/tasker-test.log`; verify file; repeat after reboot if relevant. |
| `termux-job-scheduler` (Termux:API) | Non-exact periodic Termux work (when available). | **Not exact**; system window. | Subject to Doze/battery. | May require rescheduling. | Termux:API installed; Android picks window. Not for alarms. | Schedule every 15 min/test job and confirm creation; verify by observing file/log. |
| `WorkManager` (own Android app / native mini app) | Sync, upload, backup, cleanup, deferrable work with constraints (network/charging). | **Not exact**; system batches. | Yes, within system policies. | Yes (persisted work). | Own app; user-visible notification if foreground; respect Doze. Not for exact time. | Enqueue one-time work with 5-min delay and log/file/notification output; test with network off/on if constrained. |
| `AlarmManager` (own Android app) | Reminders, alarms, exact-time action. | Exact when using exact API and permission is granted. | Yes, but limited by Doze/idle mode; use correct APIs. | Only if rescheduled on boot (`RECEIVE_BOOT_COMPLETED`). | `SCHEDULE_EXACT_ALARM` / Alarms & reminders permission on Android 12+; visible notification; beware frequent repeats. | Schedule alarm 2-3 min ahead, show notification and record timestamp; test with screen off and after reboot (if implemented). |
| System alarm/clock | Simple human reminder. | Exact. | Yes. | Yes. | Cannot run custom scripts; system UI only. | Create alarm manually and confirm sound/notification. |

### Templates

#### A) "I want a cron for a script" (reality)

Recommended answer:

1. **If the proot/terminal session will stay open:** you can use `crond` or a loop, but it is fragile.
2. **If it must run when you're not watching:** do not use proot `cron`. Use `Termux:Tasker` (Termux script) or an app with `WorkManager`/`AlarmManager` depending on exactness.
3. **Test:**

```bash
mkdir -p ~/logs
date '+%Y-%m-%d %H:%M:%S %Z start' >> ~/logs/job-test.log
# ...real command...
date '+%Y-%m-%d %H:%M:%S %Z end' >> ~/logs/job-test.log
```

Schedule that script and verify the log.

#### B) Termux script with Tasker

1. Install Termux and Termux:Tasker; grant command execution permission.
2. Put the script in `~/.termux/tasker/` and make it executable: `chmod +x ~/.termux/tasker/my-job.sh`.
3. In Tasker create a Time profile → Plugin Termux:Tasker task → script name.
4. Disable battery optimization for Termux and Tasker (Battery / Unrestricted; may vary by OEM).
5. Test at +2 min; confirm `~/logs/job-test.log`.

#### C) Android app: pick the API

- **Exact (reminder/medication/time-critical):** `AlarmManager` + notification; if exact, request/direct to exact-alarm permission; reschedule on boot.
- **Deferrable (sync, cleanup, backup):** `WorkManager` with constraints (`NetworkType`, `Charging`, etc.).
- **Long visible work:** Foreground Service with notification, only when the user expects it.

#### D) Resilience test

Pass this checklist before calling an automation good:

- [ ] Manual script/command run works.
- [ ] Scheduled run at 2-5 minutes works.
- [ ] Works with screen off (when applicable).
- [ ] Behavior after force-closing app/terminal is as expected (normally NO for proot).
- [ ] Reschedules/runs after reboot (when applicable).
- [ ] Result leaves evidence: notification, log, file or timestamp.
- [ ] No destructive action without confirmation.

### Android limits you must mention

- **Doze / App Standby:** defers work and network while device is idle.
- **Battery optimization:** can block background runs; user may need to exempt the app for the use case.
- **Exact alarms (Android 12+):** special permission; not assumed.
- **Notifications (Android 13+):** runtime permission to show visible result.
- **OEM restrictions:** Xiaomi/Huawei/Samsung/OnePlus may require "Auto-start" or extra unrestricted settings.
- **Reboot:** in-memory alarms/jobs are lost unless persisted/rescheduled.
- **proot is not an Android service:** no lifecycle guarantees.

### Anti-patterns

- "Put this in crontab" without asking whether the session stays alive.
- Using a one-minute loop for an exact reminder.
- Promising WorkManager fires at an exact clock time.
- Leaving no execution evidence.
- Asking to disable all battery optimization without explaining the cost.
