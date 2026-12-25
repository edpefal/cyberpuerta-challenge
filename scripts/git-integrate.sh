#!/usr/bin/env bash
set -euo pipefail
[[ $# -eq 1 && "$1" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo 'Indica un slug como catalog'; exit 2; }
[[ -z "$(git rev-parse --show-prefix)" && "$(git branch --show-current)" == challenge/implementation ]] || exit 2
[[ -z "$(git status --porcelain)" ]] || { echo 'Guarda o revisa los cambios antes de continuar'; exit 2; }
path="$(dirname "$PWD")/$(basename "$PWD")-wt-$1"
branch="feature/$1"
[[ -f "$path/.git" && "$(git -C "$path" branch --show-current)" == "$branch" ]] || exit 2
[[ -z "$(git -C "$path" status --porcelain)" ]] || { echo 'Hay cambios pendientes en la feature'; exit 2; }
tip=$(git rev-parse --verify "refs/heads/$branch")
[[ "$tip" == "$(git -C "$path" rev-parse HEAD)" ]] || exit 2
if git merge-base --is-ancestor "$tip" HEAD; then echo 'Sin commits nuevos'; exit 2; fi
git merge --no-ff --no-commit "$tip" || { echo 'Inspecciona git status. Para cancelar un merge activo usa git merge --abort'; exit 1; }
echo 'Integración pendiente. Revisa el diff, verifica y usa git-review.sh, git-approve.sh y git-checkpoint.sh o git merge --abort.'
