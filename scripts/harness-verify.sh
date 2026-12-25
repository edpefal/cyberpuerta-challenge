#!/usr/bin/env bash
# Run from app root after npm install. No downloads or deployment.
set -u
e2e=0
if [[ ${1:-} == --e2e ]]; then e2e=1; shift; fi
if [[ $# -ne 0 ]]; then echo "Usage: bash scripts/harness-verify.sh [--e2e]" >&2; exit 2; fi
if [[ ! -f package.json ]]; then echo "Run from Expo app root (package.json missing)." >&2; exit 2; fi
if ! command -v npm >/dev/null || ! command -v node >/dev/null; then echo 'Node/npm absent' >&2; exit 2; fi
base=$(git rev-parse HEAD 2>/dev/null || true)
if [[ -n "$(git status --porcelain 2>/dev/null)" ]]; then base=""; fi
fail=0
run() {
  local name="$1"; shift
  printf '\nRUN %s: ' "$name"; printf '%q ' "$@"; printf '\n'
  if "$@"; then printf 'PASS %s\n' "$name"; else
    local code=$?
    printf 'FAIL %s (exit %s)\n' "$name" "$code"
    fail=1
  fi
}
skip() { printf 'SKIP %s: %s\n' "$1" "$2"; }
has_script() { node -e 'const p=require("./package.json");process.exit(typeof p.scripts?.[process.argv[1]]==="string"?0:1)' "$1"; }
if [[ -x node_modules/.bin/tsc ]]; then run typecheck ./node_modules/.bin/tsc --noEmit; else echo 'FAIL typecheck: local TypeScript unavailable'; fail=1; fi
if has_script lint; then run lint npm run lint; else skip lint 'No lint script configured'; fi
if has_script test:unit; then run unit npm run test:unit; else skip unit 'No explicit noninteractive test:unit script'; fi
if [[ -x node_modules/.bin/expo ]]; then
  run web-export ./node_modules/.bin/expo export --platform web
  if [[ ! -s dist/index.html ]]; then echo 'FAIL export artifact: dist/index.html absent (single/static expected)'; fail=1; fi
else echo 'FAIL web-export: local Expo CLI unavailable'; fail=1; fi
if (( e2e )); then
  if [[ -x node_modules/.bin/playwright && -f playwright.config.ts ]]; then
    run e2e ./node_modules/.bin/playwright test --config=playwright.config.ts
  else echo 'FAIL e2e: Playwright or config missing'; fail=1; fi
else skip e2e 'Pass --e2e after configuring tests and starting server'; fi
echo "Verification exit: $fail. SKIP is not PASS; record actual evidence and inspect production separately."
if [[ -n "$base" && -f "$(git rev-parse --git-common-dir)/.harness/session.json" ]]; then
 python3 scripts/session.py check "$base" "$fail" || exit 1
fi
if git rev-parse --git-dir >/dev/null 2>&1; then python3 scripts/session.py verification "$fail" "e2e=$e2e" "clean_base=$base" || echo "Reconciliación pendiente" >&2; fi
exit "$fail"
