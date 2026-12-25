#!/usr/bin/env bash
set -eu
command -v python3 >/dev/null || { echo 'FALTA Python 3.9+'; exit 1; }
exec python3 -B "$(dirname "$0")/preflight.py" "$@"
