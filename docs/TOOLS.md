# Tool setup (before the timer)
Documentation checked 2026-12-24. Choose one install path per integration; don't install duplicates. Review third-party code/plugins/hooks, permissions and outbound data policy. Use a supported Node LTS according to Expo SDK and verify actual versions. Run commands on your Mac, not HackerRank, only if external tooling is allowed. No credentials in this harness.

## Expo skills + MCP
Official plugin (skills and MCP together):
```sh
claude plugin install expo@claude-plugins-official
codex plugin add expo2@openai-curated-remote
```
Recent create-expo-app versions may configure Expo automatically; check before installing again. Claude: restart then /mcp to authenticate Expo; Codex: Plugins UI alternative. Inspect skills actually installed rather than guessing names. CLI skills-only alternative: `npx skills add expo/skills`; select the appropriate agent and scope. Expo MCP may require account or plan for certain tools; web validation does not depend on it. Use Expo skills for UI, navigation, networking, architecture and web deploy as appropriate. Try asking about the installed Expo SDK and whether a chosen dependency supports web. Fallback: Expo docs and local package inspection.

## Callstack skills
```sh
npx skills@latest add callstackincubator/agent-skills --skill react-native-best-practices
npx skills@latest add callstackincubator/agent-skills --skill react-native-testing
```
Select Claude/Codex and install scope when prompted. Codex Plugins also offers React Native bundles. Native-only optimizations/device workflows may not apply to web. Use for correctness, maintainability and performance review. No separate Callstack MCP required.

## Context7
```sh
npx ctx7 setup --claude
npx ctx7 setup --codex
```
Choose MCP mode, complete OAuth and restart. Claude plugin alternative: `claude plugin marketplace add upstash/context7` then `claude plugin install context7@context7-marketplace`; authenticate via /mcp. Codex plugin alternative: see official client guide in SOURCES.md. Do not paste API keys into config or terminal history. Verify a query for an installed version of Expo Router or React Native Web. Only send library/version and API questions, not the private brief. Fallback: official docs.

## Playwright MCP
```sh
claude mcp add playwright npx @playwright/mcp@latest
codex mcp add playwright npx "@playwright/mcp@latest"
```
Alternative for Claude only: copy config/mcp.json.example to project .mcp.json after reviewing/merging, instead of CLI setup. Approve project MCP explicitly. Use a dedicated browser profile (not personal logged-in browser); navigate only to authorized app pages. Confirm /mcp in Claude or `codex mcp list`, then test localhost screenshot, click and resize. MCP browser automation is separate from repeatable Playwright Test.
For automated tests in the Expo app:
```sh
npm install -D @playwright/test
npx playwright install chromium
cp config/playwright.config.ts.example playwright.config.ts
mkdir -p tests/e2e
```
Only copy if config absent; write real test cases during challenge. Run local server in another terminal, then `npx playwright test`. For production: `BASE_URL=https://YOUR-APP.vercel.app npx playwright test`. Do not run destructive or private-data tests against production. Fallback: manual browser and documented checks.

## Impeccable
```sh
npx skills add pbakaus/impeccable
```
Or `npx impeccable install` and follow prompts; Claude marketplace /plugin marketplace add pbakaus/impeccable then Discover; Codex Plugins search Impeccable. Restart and initialize design context from actual challenge; /impeccable init if using the full installed integration. Hooks optional; inspect and approve only if desired. This harness does not enable hooks. Use for visual audit, do not replace RN Web components with DOM-only markup unless justified. No separate Impeccable MCP needed.

## Rehearse — evidence checklist
- `bash scripts/harness-preflight.sh` (project diagnostics, including account status).
- Claude/Codex login, remaining quota, /agents, /mcp or MCP list, available skills.
- Ask each tool a harmless test question. Confirm actual tool invocation rather than relying on generated text.
- Run a disposable Expo app, check web localhost, browser and test runner, then deploy practice app and open public URL without login.
- Freeze known working versions/config after rehearsal. Latest commands are installer entry points, not reproducibility guarantees; preserve package-lock.json in the challenge app.
- If a provider fails during exam, fall back to a working agent/manual docs/review; don't burn time debugging optional integrations.
