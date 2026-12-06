---
name: Puente CI/CD / CI bridge
description: ES: Orquesta pipelines CI/CD (GitHub Actions/GitLab CI) generando comandos/API requests seguros, tracking y descarga de artefactos; sin ejecutar ni exponer tokens. EN: Orchestrates CI/CD pipelines (GitHub Actions/GitLab CI) by generating safe commands/API requests, tracking and artifact downloads; without executing or exposing tokens.
---

# Puente CI/CD / CI bridge

## ES
Este plugin **no ejecuta comandos ni llama APIs**. Genera comandos seguros (`gh`/`curl`) y plantillas de API, y guarda registros locales (sin tokens).

1. `cb_trigger`: prepara un disparo (GitHub Actions `workflow_dispatch` o GitLab pipeline). Usa `token_env` (por defecto `GITHUB_TOKEN`/`GITLAB_TOKEN`); **no pegues tokens**.
2. `cb_status`: genera consulta de estado por `record_id` o por `repo`+`run_id`.
3. `cb_download`: genera comando para descargar artefactos a `~/` o `/sdcard/` (verifica run_id y destino).
4. `cb_list`: lista registros locales.

Seguridad: nunca guarda valores de tokens, solo nombres de variables de entorno. Revisa repo/workflow/ref antes de ejecutar. Usa solo repos que el usuario autorizó.

## EN
This plugin **does not execute commands or call APIs**. It generates safe commands (`gh`/`curl`) and API templates, and stores local records (no tokens).

1. `cb_trigger`: prepares a trigger (GitHub Actions `workflow_dispatch` or GitLab pipeline). Uses `token_env` (default `GITHUB_TOKEN`/`GITLAB_TOKEN`); **do not paste tokens**.
2. `cb_status`: generates a status check by `record_id` or by `repo`+`run_id`.
3. `cb_download`: generates an artifact download command to `~/` or `/sdcard/` (verify run_id and destination).
4. `cb_list`: lists local records.

Safety: never stores token values, only env var names. Review repo/workflow/ref before running. Use only repos the user authorized.
