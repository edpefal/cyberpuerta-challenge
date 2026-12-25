**Política vigente** · Lee [Control del simulacro](CONTROL.md). Una revisión humana por cambio. Los lotes requieren petición explícita. Instala los hooks en cada worktree.

# Vercel deployment — Expo web
Use an account/project you control. Confirm rules permit public deployment and source transfer to Vercel; do not deploy the harness notes or brief. Free tier constraints, account visibility and team settings vary. Never put server secrets in EXPO_PUBLIC_* or any client bundle.

## Before exam
Install and authenticate Vercel CLI: `npm install -g vercel@latest`, `vercel login`, `vercel whoami`. Or use npx vercel. Rehearse on harmless example. No public publication until authorized.

## In actual app
1. Choose output based on requirements. For a client-only SPA, merge `"web": {"output":"single"}` under existing expo app config (do not replace full config). Copy config/vercel.single.json to root vercel.json if none exists. For pre-rendered static routes choose `"static"` and config/vercel.static.json (no catch-all rewrite; verify each route on refresh). Server/API routes need a different deployment strategy; do not apply either config blindly.
2. Merge config/vercelignore.example into .vercelignore; review Git and files to upload. This excludes notes and tooling; ensure source and necessary lock/config remain. Avoid committing secrets or restricted task text to public Git. If any mandatory build input is excluded, adjust deliberately rather than exposing private notes.
3. Run `bash scripts/harness-verify.sh` after dependencies installed; or `npx expo export -p web`. Confirm dist/index.html and assets (single/static expected). `npx expo serve` to preview exported app (use actual printed URL/port); verify first.
4. Human explicitly approves target, source upload and public content. From app root run `vercel --prod` (or `npx vercel --prod`). Select correct account/project; Vercel builds with vercel.json. Keep exact production URL.
5. In fresh browser context (no Vercel login) open URL; check route refresh, interactive flow, assets, console/network errors, viewport. Record exact URL and snapshot/commit; if deployment protection blocks anonymous access, fix authorized settings or use permitted alternative.
6. Re-export and publish after corrections; confirm newest URL and behavior before submission.

## Failure playbook
- Wrong build/output: inspect Vercel build logs, verify web output, package-lock and root directory; avoid random dependency upgrades.
- API/CORS: verify actual web requests and API permission; don't proxy secrets in client or fabricate data.
- Auth/visibility: check account/project protection settings with human. Don't assume a preview URL is public.
- If Vercel blocked: use an already rehearsed authorized alternative (e.g. Netlify static hosting; SPA fallback requires routing config). Preserve working production version if a later fix fails. State limitations. Never claim localhost as production.
