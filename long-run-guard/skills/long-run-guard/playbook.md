# Playbook / Guía de tramos

## ES — Plantillas de checkpoint

### Plantilla rápida
- `goal`: objetivo concreto
- `done`: ["..."]
- `next`: "siguiente acción pequeña y verificable"
- `artifacts`: ["ruta/archivo"]
- `percent`: 0-100

### Patrones

1. **Refactor/migración grande (muchos archivos)**
   - `lr_start` con lotes: "lote 1 (archivos A-C)", "lote 2 (D-F)", etc.
   - Por lote: buscar → editar → validar → `lr_checkpoint`.
   - Nunca tocar todo el repo en un solo tramo.

2. **Build/test largo**
   - Checkpoint antes de lanzar.
   - Si puede tardar >45s, ejecutar en background y registrar estado (`running/blocked`) con cómo verificar salida.
   - Al volver: leer resultado, checkpoint, siguiente corrección.

3. **Auditoría/revisión**
   - Lote por carpeta/componente.
   - Guardar hallazgos parciales en `notes/artifacts` (sin secretos).

4. **Cuando hay corte**
   - Usuario: “continúa”.
   - Agente: `lr_resume` → repetir `next` exacto → checkpoint.

## EN — Checkpoint templates

### Quick template
- `goal`: concrete objective
- `done`: ["..."]
- `next`: "next small verifiable action"
- `artifacts`: ["path/file"]
- `percent`: 0-100

### Patterns

1. **Large refactor/migration (many files)**
   - `lr_start` with batches. Per batch: find → edit → validate → `lr_checkpoint`.
2. **Long build/test**
   - Checkpoint before launch; for >45s prefer background + status checkpoint.
3. **Audit/review**
   - Batch by folder/component; store partial findings.
4. **After a cut**
   - User says “continue”; agent calls `lr_resume` and continues from `next`.
