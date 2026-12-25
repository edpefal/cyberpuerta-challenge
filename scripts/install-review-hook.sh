#!/usr/bin/env bash
set -eu
if git config --get core.hooksPath >/dev/null; then echo 'Conserva tu gestor de hooks y revisa la integración manual'; exit 2; fi
hook="$(git rev-parse --git-path hooks)/pre-commit"
mkdir -p "$(dirname "$hook")"
set -C
cat > "$hook" <<'HOOK'
#!/bin/sh
exec python3 scripts/human-review.py guard
HOOK
chmod +x "$hook"
