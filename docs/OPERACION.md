**Política vigente** · Lee [Control del simulacro](CONTROL.md). Una revisión humana por cambio. Los lotes requieren petición explícita. Instala los hooks en cada worktree.

Consulta [sincronización de sesión](SYNC.md) para grupos y migración. Esta guía sustituye la regla de un ID por requisito.

# Guía de sesión
Desde la raíz de una app con Git inicializado y al menos un commit, usa Python 3.9+ en macOS/Linux. Fusiona las exclusiones .gitignore y .vercelignore antes de escribir datos. Conserva docs/DEVLOG.md, REVIEW-LOG.md y QA-REPORT.md como plantillas locales sin seguimiento en proyectos nuevos. Si ya están versionados, evita editarlos durante G3. El estado operativo se guarda en .harness dentro del directorio común de Git. La ruta real aparece al consultar el estado. Las capturas quedan en .harness/evidence del worktree.

## Comenzar
Ejecuta una vez por repositorio. Si ya inició HackerRank usa los minutos que quedan. El reloj oficial prevalece.
```bash
bash scripts/challenge-start.sh --minutes 120
bash scripts/challenge-status.sh
# Opcional tras git-init, en un repositorio dedicado
bash scripts/install-review-hook.sh
```
El hook pre-commit aplica a todos los worktrees y ramas del repo. No reemplaza otros hooks. Para retirarlo inspecciona git rev-parse --git-path hooks/pre-commit y elimina únicamente el hook instalado aquí. Es una protección local eludible. Requiere el script de revisión presente en cada rama.

## Orquestación
Consulta status antes de cada delegación. A 60 minutos concentra el esfuerzo en P0, a 35 estabiliza, a 20 congela alcance y prepara publicación, a 10 revisa entrega. No hay proceso en segundo plano. Usa next tras cada intervención. Para recuperar contexto lee SESSION-STATE.md en la ruta indicada, consulta git status y comprueba la revisión en curso antes de retomar.
Tras G1 reemplaza filas de ejemplo de SPEC. Registra cada requisito FR- o NFR- seguido de números con su prioridad real. Usa el ID de tarea o un checkpoint vinculado en git-review.sh. Ejemplo de sintaxis para adaptar a tus datos reales.
```bash
python3 scripts/session.py task T-001 P0 FR-001
python3 scripts/session.py next "Revisar T-001"
python3 scripts/session.py decision T-001 modified "Propuesta original" "Ajuste y motivo humano"
```
Categorías accepted, modified, challenged, corrected y rejected. Antes de añadir dependencias revisa alternativas instaladas, compatibilidad Expo/web, coste y aprobación humana de dependencias importantes. Revisa secretos y datos del cliente antes del release.

## Cerrar una tarea
Realiza G3, integra la rama si aplica y desde integración limpia ejecuta
```bash
bash scripts/harness-verify.sh --e2e
python3 scripts/session.py done T-001 "Prueba y resultado observado" "Criterio y evidencia visual"
python3 scripts/session.py audit
```
Sin E2E instalado omite --e2e y documenta la prueba manual. DONE exige commit G3 alcanzable, decisión, verificación exitosa y dos evidencias declaradas. Solo registra done tras comprobar aceptación. SKIP requiere justificación. Audit exige cobertura de IDs, P0 terminados y HEAD limpio verificado. No valida semántica, autenticidad de declaraciones ni funcionalidades extra. Contrasta TRACEABILITY.md con SPEC y usa la segunda revisión.
```bash
bash scripts/harness-review.sh --assessment
```
En G4 decide prioridades y vuelve a G3 para correcciones. En integración repite verificación y auditoría después de cambios. Mantén una sesión de orquestación responsable de las escrituras compartidas.

## Capturas
Instala playwright como dependencia de desarrollo y Chromium durante el ensayo. Usa una ruta y un selector CSS visible de la app real.
```bash
npm install -D playwright
npx playwright install chromium
node scripts/visual.cjs http://localhost:8081 '#root'
node scripts/visual.cjs http://localhost:8081 '#root' full
```
El modo rápido usa 390 y 1440 px. El completo añade 360, 430 y 768. Repite por ruta. Comprueba HTTP, errores de página y desbordamiento horizontal. Revisa manualmente imágenes, controles, foco, estados y contraste.

## Publicación, recuperación y entrega
Después de G5, comprueba la URL pública en incógnito y confirma que corresponde al HEAD verificado. Sustituye los valores ilustrativos.
```bash
python3 scripts/session.py stable stable-v1 https://example.org "Resultado real de prueba pública"
bash scripts/generate-delivery-report.sh
# Solo para recuperar sin tocar el árbol actual
python3 scripts/session.py recover stable-v1 ../rescate
```
La etiqueta conserva el código y la URL registrada. No restaura el hosting ni garantiza que el dominio siga sirviendo esa versión. El borrador privado EVIDENCE-DRAFT.md se vuelve a generar con cada ejecución. Incluye extractos de trabajo sin depurar. Redacta la respuesta final aparte, elimina datos sensibles, omisiones y plantillas y revisa cada afirmación antes de enviar.
