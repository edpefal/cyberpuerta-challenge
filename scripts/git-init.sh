#!/usr/bin/env bash
set -euo pipefail
[[ -f package.json ]] || { echo 'Ejecuta en la raíz de la app'; exit 2; }
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then git init -b main; fi
[[ -z "$(git rev-parse --show-prefix)" ]] || exit 2
if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  git diff --cached --quiet || { echo 'Revisa primero los cambios en staging'; exit 2; }
  git commit --allow-empty -m 'chore: initialize challenge repository'
fi
branch=$(git branch --show-current)
case "$branch" in
 challenge/implementation) exit 0 ;;
 main|master) git switch -c challenge/implementation ;;
 *) echo "Revisa la rama base $branch"; exit 2 ;;
esac
