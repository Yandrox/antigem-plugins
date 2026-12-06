---
id: ui-test-toolkit
name: UI Test Toolkit
description: "ES: Kit offline unificado de pruebas UI. Úsalo para grabar/reproducir flujos browser_mcp con aserciones, comparación y reportes, y para grabar/ejecutar/comparar tests de mini apps con capturas. EN: Unified offline UI testing toolkit. Use it to record/replay browser_mcp flows with assertions, comparison and reports, and to record/run/compare mini app tests with screenshots."
---

# UI Test Toolkit / Kit de pruebas UI

ES: Unifica flujos browser y tests de mini apps. Mantiene las mismas tools.
EN: Unifies browser flows and mini app tests. Keeps the same tools.

## Qué incluye / What's included
- **Browser Flow Recorder** (`flow_save`, `flow_list`, `flow_check`, `flow_compare`, `flow_report`) — ver `browser-flow-recorder.md`.
- **MiniApp Test Runner** (`test_record`, `test_run`, `test_compare`, `test_report`) — ver `tests-miniapp.md`.

## Reglas comunes / Common rules
- Offline/local. No red.
- Redacta secretos antes de guardar flujos.
- Usa aserciones/observaciones reales; no asumas éxito sin verificar.
- Guarda evidencia (capturas/reportes) cuando ayude a reproducir.
