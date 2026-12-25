**Política vigente** · Lee [Control del simulacro](CONTROL.md). Una revisión humana por cambio. Los lotes requieren petición explícita. Instala los hooks en cada worktree.

# Tu intervención durante los 120 minutos

| Puerta | Momento | Decisión humana |
|---|---|---|
| G1 | Antes de diseñar | Confirma requisitos, prioridades y supuestos en SPEC |
| G2 | Antes de editar la app | Aprueba PLAN, diseño, dependencias y estrategia Git |
| G3 | Cada slice, corrección y merge | Inspecciona diff, riesgos y pruebas. Autoriza el contenido exacto |
| G4 | Tras QA y Codex | Elige qué corregir y qué riesgo aceptar. Cada corrección vuelve a G3 |
| G5 | Antes de cada publicación | Confirma destino, SHA, evidencias y contenido público. Después comprueba la URL sin sesión |

G1, G2, G4 y G5 son pausas conversacionales registradas en REVIEW-LOG. G3 se exige en git-checkpoint.sh. Planea 2–3 minutos por cambio y usa el tiempo real de HackerRank. Si hace falta recorta extras.

## Ciclo G3
1. El desarrollador se detiene. El orquestador muestra git status --short, revisa archivos nuevos y prepara rutas explícitas con git add -- RUTA. Incluye archivos nuevos del proyecto base. Los archivos privados se excluyen antes de comenzar. No ocultes cambios de implementación con .gitignore. Revisa también imágenes y binarios visualmente.
2. El orquestador ejecuta las verificaciones aplicables, resume resultados reales y pide la revisión desde la raíz del worktree. Ejemplo de sintaxis con datos que debes sustituir.

```bash
bash scripts/git-review.sh T-001 85 "FR-001 | pruebas ejecutadas y resultado | riesgos"
```

3. Revisa el diff completo con git diff --cached HEAD o Source Control → Staged Changes. Prueba la UI. Puedes pedir SHOW_DIFF o EXPLAIN sin aprobar. Responde **Aprobado** o **Approved** en un mensaje independiente para la revisión actual. Claude registra la respuesta con el ID mostrado y realiza el checkpoint. También puedes responder **Solicito cambios**, **Explica**, **Diff** o **Rechazo**. El script valida ID y contenido, pero confía en Claude para identificar el mensaje humano.

### Alternativa opcional por terminal
Si prefieres aprobar manualmente, ejecuta en la misma carpeta

```bash
bash scripts/git-approve.sh
```

Escribe APPROVE seguido de un espacio y del ID que apareció al final de la revisión. Comunica al orquestador que aprobaste. No compartas tu terminal de aprobación con el agente. Si prefieres cambios, usa una de estas acciones en lugar de aprobar.

```bash
bash scripts/git-request-changes.sh "Explica qué se debe corregir"
bash scripts/git-reject.sh "Motivo para replantear el enfoque"
```

Ambas invalidan la aprobación y conservan el trabajo. Tras corregir, vuelve al paso 1. Cada nueva revisión reemplaza el ID anterior. El orquestador solo confirma tras tu aprobación.

```bash
bash scripts/git-checkpoint.sh "feat(FR-001): complete T-001"
```

4. En un merge revisa el resultado combinado contra HEAD, incluso tras resolver conflictos. Usa el mismo ciclo antes del commit de integración. Para la promoción fast-forward revisa el SHA final en G5. Mientras revisas A, B puede avanzar únicamente en un worktree independiente.

## Alcance del control
Se compara rama, HEAD, árbol del índice Git y MERGE_HEAD. El árbol incluye archivos nuevos preparados. Se bloquean cambios sin preparar y archivos nuevos no ignorados. No se detectan archivos ignorados ni ediciones revertidas antes de comprobar. No ejecutes escritores simultáneos ni hooks que alteren el índice durante el commit. Si falla, vuelve a revisar. El registro por worktree se consulta con

```bash
cat "$(git rev-parse --git-path human-review/events.jsonl)"
```

Resume las decisiones en REVIEW-LOG antes de eliminar worktrees. Mantén esa bitácora local fuera del índice para no modificar lo revisado. El control es de flujo local. No autentica identidad ni impide saltarse los scripts con Git directo, herramientas con terminal o cambios a los scripts. No instala hooks ni modifica permisos globales. Para una barrera independiente usa permisos separados y revisión de PR en un remoto autorizado.


## Actualización incremental
Desde el ZIP nuevo ejecuta python3 scripts/upgrade-chat.py /ruta/de/la/app o pide a Claude que lo ejecute. Comprueba los archivos de la versión anterior antes de modificarlos. Los archivos personalizados se conservan y se indican para fusión. Repite para worktrees activos. El adjuntador original conserva los archivos diferentes. Pide a Claude releer las instrucciones actualizadas. Conserva el reloj y los cambios de la app. Si hay cambios visibles en Git, separa la actualización del trabajo pendiente y vuelve a presentar G3 con el diff actualizado. No reutilices una aprobación anterior.
