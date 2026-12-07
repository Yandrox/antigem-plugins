---
name: Migrar sesión / Session handoff
description: ES: Empaqueta y migra sesiones/proyectos entre el teléfono y un servidor remoto (VPS) con comandos rsync/ssh seguros, manifiestos y tracking. EN: Package and migrate sessions/projects between phone and a remote server (VPS) with safe rsync/ssh commands, manifests and tracking.
---

> Nota / Note: Esta skill ahora forma parte del plugin unificado `handoff-toolkit` (Handoff Toolkit). / This skill is now part of the unified `handoff-toolkit` plugin (Handoff Toolkit).

# Migrar sesión / Session handoff

## ES

Este plugin **no ejecuta SSH/rsync/tar ni transfiere datos por sí mismo**. Genera manifiestos y comandos seguros para que el agente los ejecute solo con autorización del usuario.

1. `ho_pack`: crea un manifiesto JSON (archivos, tamaño, excludes, env keys solo por nombre) y comandos `tar` sugeridos. Por defecto `dry_run:true` (no escribe).
2. `ho_send`: genera comando `rsync`/`scp` hacia un remoto (`host/user/port/path/key_path`). Por defecto `--dry-run`.
3. `ho_receive`: genera comando para traer desde remoto y opcionalmente restaurar (`unpack`).
4. `ho_sync`: genera push/pull/both con excludes seguros.
5. `ho_list`: lista sesiones/manifiestos registrados.

Seguridad: valida rutas locales (`~/` o `/sdcard/`), valida host/user/path remoto, no guarda valores de env, no incluye contraseñas, y evita `--delete` por defecto. Revisa siempre el dry-run antes de ejecutar.

## EN

This plugin **does not run SSH/rsync/tar and does not transfer data by itself**. It generates manifests and safe commands for the agent to run only with user authorization.

1. `ho_pack`: builds a JSON manifest (files, size, excludes, env key names only) and suggested `tar` commands. Defaults to `dry_run:true` (no write).
2. `ho_send`: generates an `rsync`/`scp` command to a remote (`host/user/port/path/key_path`). Defaults to `--dry-run`.
3. `ho_receive`: generates a fetch command and optional restore (`unpack`).
4. `ho_sync`: generates push/pull/both with safe excludes.
5. `ho_list`: lists recorded sessions/manifests.

Safety: validates local paths (`~/` or `/sdcard/`), validates remote host/user/path, never stores env values, never includes passwords, and avoids `--delete` by default. Always review dry-run before executing.
