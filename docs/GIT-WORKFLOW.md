# Antes de cualquier checkpoint sigue [G3](HUMAN-REVIEW.md), también en worktrees y merges. Sustituye los tiempos de ejemplo.

# Git para 120 minutos

## Inicio
Trabaja desde la raíz Git de la app. Usa Git moderno con switch e init -b, Bash y una identidad Git configurada. El orquestador administra Git local. Codex revisa en solo lectura. El arquitecto registra tareas y dependencias en PLAN. Diseño y QA pueden trabajar simultáneamente en archivos distintos.

Antes de pegar el enunciado, fusiona .gitignore y verifica que docs/BRIEF.md esté ignorado y fuera del índice. Si ya se rastrea, revisa su historial antes de poner contenido privado. Mantén locales las notas sensibles mediante .git/info/exclude si corresponde. El instalador conserva archivos existentes.

```bash
git status # si ya existe repo
bash scripts/git-init.sh
git check-ignore docs/BRIEF.md
git ls-files docs/BRIEF.md # debe quedar vacío
```
En una app sin historial se crea un commit vacío. En main o master se abre challenge/implementation desde HEAD. Si ya existe esa rama, revisa git status y usa git switch challenge/implementation. Conserva cualquier rama inicial proporcionada por el evaluador si las reglas lo exigen.

## Modo estándar
Incluye el proyecto base, scripts, dependencias y contratos necesarios en un primer commit revisado. Selecciona rutas reales, revisa secretos y diff completo. El script confirma todo el índice preparado, sin añadir archivos. El filtro por nombres es parcial.
```bash
git status --short
git add -- docs/SPEC.md docs/PLAN.md
git diff --cached
bash scripts/git-review.sh PLAN 100 "Revisión documental"
# Claude registra el Aprobado de esta revisión según prompts/HUMAN-APPROVAL.md
bash scripts/git-checkpoint.sh "docs: approve scope and plan"
```
Para cada tarea ejecuta sus pruebas, selecciona solo sus rutas y repite con un mensaje como `feat(FR-001): implement T-001`. Registra SHA, resultado y tiempo en DEVLOG. Evita git add global. Antes de publicar revisa que el código de la versión esté confirmado.

## Modo paralelo opcional
Solo para dos tareas independientes que ahorren tiempo después de instalar dependencias e integrar. Congela tipos, navegación, estado compartido, tokens y lockfile. Si ambas tocan esos archivos, continúa en serie. El orquestador asigna rutas y un directorio por agente. Las restricciones de rutas se supervisan manualmente.
```bash
bash scripts/git-create-worktree.sh catalog
bash scripts/git-create-worktree.sh favorites
git worktree list
```
En cada ruta impresa usa npm ci si hay package-lock, puertos distintos si ejecutas dos servidores y una sesión con ese directorio de trabajo. Los archivos ignorados y node_modules no se copian. Entrega solo los criterios autorizados. Sigue prompts/PARALLEL-IMPLEMENTATION.md. El orquestador entra en cada directorio, revisa git status, prepara rutas concretas y ejecuta git-checkpoint.sh. Vuelve a la raíz de integración con ambos árboles limpios.

```bash
bash scripts/git-integrate.sh catalog
git status
git diff --cached
bash scripts/harness-verify.sh
# Solo tras revisar y verificar
bash scripts/git-review.sh MERGE-catalog 40 "Indicar resultados reales"
# Claude registra el Aprobado de esta revisión según prompts/HUMAN-APPROVAL.md
bash scripts/git-checkpoint.sh "merge: integrate catalog"
```
Repite para favorites y prueba ambas funcionalidades juntas. Si hay conflicto, inspecciona git status y git diff. Resuelve por contrato, añade rutas resueltas y repite pruebas antes del commit. Para cancelar una fusión activa usa git merge --abort. Si falla una prueba, conserva la versión estable y corrige en la rama de origen tras abortar. Ningún script elimina ramas ni publica.

## Cierre
Comprueba el SHA revisado por Codex y vuelve a validar cualquier cambio posterior. Tras comprobar producción puedes etiquetar el commit con git tag release-1. Si la base es main y está limpia, usa git switch main seguido de git merge --ff-only challenge/implementation. Sustituye main por master si corresponde. Si diverge, revisa el historial antes de integrar. Tras verificar que las ramas están integradas y limpias, elimina cada worktree con git worktree remove RUTA y opcionalmente git branch -d feature/catalog. Sin force. No se requiere push para el flujo local.
