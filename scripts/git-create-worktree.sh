#!/usr/bin/env bash
set -euo pipefail
[[ $# -eq 1 && "$1" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo 'Indica un slug como catalog'; exit 2; }
[[ -z "$(git rev-parse --show-prefix)" && "$(git branch --show-current)" == challenge/implementation ]] || exit 2
[[ -z "$(git status --porcelain)" ]] || { echo 'Guarda o revisa los cambios antes de continuar'; exit 2; }
path="$(dirname "$PWD")/$(basename "$PWD")-wt-$1"
branch="feature/$1"
git worktree add -b "$branch" "$path" HEAD
echo "$path"
