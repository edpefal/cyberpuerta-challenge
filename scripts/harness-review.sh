#!/usr/bin/env bash
set -euo pipefail
if [[ ! -f prompts/CODEX-REVIEW.md || ! -f docs/BRIEF.md ]]; then echo 'Run from app root with attached harness.' >&2; exit 2; fi
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then echo 'Initialize or enter the app Git repository first.' >&2; exit 2; fi
command -v codex >/dev/null || { echo 'Codex CLI missing.' >&2; exit 2; }
echo 'Review is read-only; do not run until authorized to share the brief/code with Codex. Check your account and configured MCP/hooks before starting.' >&2
# Prompt via stdin, fresh context. Human may redirect stdout to a private report.
prompt=prompts/CODEX-REVIEW.md
if [[ ${1:-} == --assessment ]]; then prompt=prompts/ASSESSMENT.md; fi
exec python3 scripts/ops.py codex "$@"
