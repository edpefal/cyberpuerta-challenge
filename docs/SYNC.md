**Política vigente** · Lee [Control del simulacro](CONTROL.md). Una revisión humana por cambio. Los lotes requieren petición explícita. Instala los hooks en cada worktree.

# Sincronización de la sesión

## Simulacro en curso
Pide al orquestador ejecutar desde la app el script del ZIP nuevo con la ruta absoluta o relativa correspondiente. Ejemplo para carpetas hermanas

    python3 ../mobile-ai-harness/scripts/upgrade-session.py .

El instalador actualiza archivos idénticos a la versión conversacional anterior. Conserva archivos personalizados y comunica diferencias. Si hay conflictos, fusiona los cambios antes de continuar. No reinicies el reloj. Repite en worktrees activos. Si el código revisado cambia, renueva G3. Se conserva el historial de aprobaciones. El primer acceso al estado anterior crea before-sync.json en el área privada de Git. El instalador no hace commits ni actúa sobre servidores.

## Contrato del orquestador
El orquestador ejecuta los comandos. Solo el usuario decide las aprobaciones. Tras G1 ejecuta python3 scripts/session.py spec y después de G2 usa plan. SPEC contiene IDs FR-001 o NFR-001. PLAN admite filas de tabla con tarea S0 o T-001 en columna 1, IDs explícitos separados por comas en columna 2 y una celda P0, P1 o P2. Sin prioridad explícita se asume P0. Quita filas ilustrativas. Para otros formatos registra o corrige relaciones explícitamente. Cada línea opcional CHECKPOINT va fuera de tablas.

    | S1 | FR-001, FR-002 | P0 |
    | S2 | FR-003, NFR-001 | P1 |

    CHECKPOINT G3-A = S1 S2

Usa bash scripts/session-reconcile.sh al recuperar una sesión. Contrasta PLAN, SPEC, git show SHA y el registro de revisiones. La reconciliación agrega tareas ausentes y conserva el mapeo previo. No infiere rangos de nombres. Verifica cada relación antes de vincular. Ejemplos con IDs ficticios

    python3 scripts/session.py task S3 P0 FR-004 FR-005
    python3 scripts/session.py map S3 FR-004 FR-005 FR-006
    python3 scripts/session.py link G3-A S1 S2
    python3 scripts/session.py begin S3
    python3 scripts/session.py next "Completar S3"

Usa link antes de revisar un grupo o para reconciliar un grupo histórico. El ID de checkpoint debe ser único por grupo. Usa otro ID para una corrección. Si una relación histórica fue incorrecta revisa también las tareas desvinculadas y sus evidencias antes de cerrar. Si el ID coincide con una tarea registrada, la asociación es directa. El estado compartido recoge eventos al revisar, solicitar cambios, aprobar y confirmar. No cambies la SPEC desde un árbol atrasado. Consulta status antes de delegar y corrige alertas en el próximo punto seguro.

## Evidencia
harness-verify.sh registra intentos incluso con cambios locales. Una ejecución sobre HEAD limpio se registra además en checks. Una verificación global no demuestra pruebas por requisito. Registra las decisiones humanas reales mediante decision y los resultados observados de cada tarea. Usa implemented o verified para avances previos a G3. El cierre done exige commit integrado, comprobación limpia, decisión y evidencias. Conserva COMMITTED y añade completed. Tras G5 y smoke test usa stable y solo entonces registra deployed o production por tarea. Ejemplos

    python3 scripts/session.py implemented S3
    python3 scripts/session.py verified S3 "resultado local observado"
    python3 scripts/session.py done S3 "prueba local" "aceptación observada"
    python3 scripts/session.py deployed S3 "URL y versión"
    python3 scripts/session.py production S3 "flujo observado en URL pública"
    python3 scripts/session.py audit
    python3 scripts/session.py finish

finish genera el borrador privado y no envía la prueba. Las decisiones de chat, inicio de tarea, resultados por flujo y URL externa dependen del orquestador. Los scripts no escuchan la conversación. Las acciones históricas registradas posteriormente deben identificarse como reconstruidas. No rellenes huecos con resultados inventados. Revisa SESSION-STATE.md y TRACEABILITY.md en el directorio que muestra status.
