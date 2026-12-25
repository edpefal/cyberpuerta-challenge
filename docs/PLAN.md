Consulta [sincronización de sesión](SYNC.md) para grupos y migración. Esta guía sustituye la regla de un ID por requisito.

# PLAN — implementation
Status: APPROVED | Human approval: G2 APPROVED ("Aprobado" in chat, 2026-12-25)

## Architecture decision (proposed for G2)
- Expo SDK 58, expo-router, TypeScript. Pragmatic clean architecture (NFR-007):

| Layer | Contents |
|---|---|
| `src/domain` | Product and cart entities, pure rules (totals, clamp, reconcile, filter/sort), ports |
| `src/application` | Use cases: load catalog (page 1, then 2..N), change cart, restore and reconcile cart, share product (S4) |
| `src/infrastructure` | `HttpCatalogRepository` (DTO mapping, errors, simulate), `AsyncStorageCartRepository`, share adapter (S4) |
| `src/presentation` | Screens, components, hooks and contexts that receive use cases |
| `src/di` | Single composition root that builds adapters and use cases |
| `src/app` | Thin expo-router routes only: `index`, `producto/[id]`, `carrito`; root layout mounts the DI provider |

- Dependency rule: domain imports nothing outside domain; application imports domain; infrastructure imports domain; presentation imports application and domain; only `di` imports infrastructure; routes import presentation and `di`.
- Ports: `CatalogRepository`, `CartRepository`, `ProductSharer` (added only in S4). Abstract only I/O and volatile dependencies; no DI library, no speculative interfaces.
- Trade-off: more files and about 4 min extra in S1 versus feature folders with direct calls (faster, but coupled to HTTP and storage). Accepted per human instruction.
- List: React Native `FlatList` (2 columns, memoized cards) with `expo-image`. In-memory filter/sort with `useMemo` and `useDeferredValue`. No query library.
- Cart state: context + reducer in presentation over domain rules, persisted through the port with a versioned key.
- Persistence: `npx expo install @react-native-async-storage/async-storage` (only new runtime dependency; needs G2). Uses localStorage on web and works natively. Alternatives: raw `localStorage` (no dependency, web only, native would lose the cart); `expo-sqlite/kv-store` (heavier web setup, verify in docs).
- Rejected: TanStack Query, Zustand (little gain here); server-paginated infinite scroll (no server search/sort); FlashList (add only if scrolling is observably poor).
- Deploy: `app.json` currently has `web.output: "server"`; change to `"single"` and add `vercel.json` (output `dist`, rewrite to `/index.html`).
- Tooling: no ESLint config exists; the first `npx expo lint` installs eslint dev dependencies. Approve this at G2.
- Before code: read the SDK 58 versioned Expo docs (AGENTS.md).

## Vertical slices
Each slice has its own G3 (2–3 min, included in budget). Serial, no batching.

| Slice | IDs | Priority | Scope | Verification | Budget / owner | Status |
|---|---|---|---|---|---|---|
| S0 | NFR-006 | P0 | Baseline commit of harness and docs (no app code; ignored private files stay out) | review staged diff; `git check-ignore docs/BRIEF.md`; secrets check | 3 min / orchestrator | TODO |
| S1 | FR-001, FR-002, FR-003, NFR-001, NFR-007, NFR-008 | P0 | Remove template; layers, catalog port and HTTP adapter, composition root, virtualized catalog, loading/empty/error/retry, simulate; semantic light/dark theme tokens in presentation (`userInterfaceStyle` is already "automatic"); web output and vercel.json | tsc, lint, export; import search for NFR-007; browser at 390 px with each simulate mode, in light and dark; 247 items reachable | 27 min / developer | TODO |
| S2 | FR-007, FR-008, FR-009 | P0 | Cart rules, cart port and adapter, stock limits, sold-out, persistence, reconcile | tsc, lint, export; add up to stock, reload, corrupt storage value | 17 min / developer | TODO |
| S3 | FR-004, FR-005, FR-006, NFR-003 | P0 | Detail route, search, price sort, capacity and stock filters, visual polish | tsc, lint, export; search, combine filters, back keeps state | 16 min / developer | TODO |
| S4 | FR-010 | P2 | Cold deep link, not-found, share/copy | export; open valid and unknown id in a new private window | 8 min / developer | TODO |

Cross-cutting: NFR-004 and NFR-007 checked in every G3; NFR-002, NFR-005, NFR-006 closed at release.

Verification commands: `npm run test:unit` (jest-expo, added in S1 at human request); `npx tsc --noEmit`; `npx expo lint`; `npx expo export -p web`; then `bash scripts/harness-verify.sh` on clean HEAD.

## Time caps (about 100 min total; check against the harness clock)
G1 3 · design, QA plan, G2 8 · S0 3 · S1 27 · S2 17 · first deploy with G5 (by release-engineer, after S2) 6 · S3 16 · S4 8 (only if 35+ min remain after S3) · QA and G4 8 · final deploy with G5 4 · notes and G6 6. Total 106 with S4, 98 without. This exceeds the about 103 min left at G1, so treat S4 as dropped unless the clock allows. Public repo publication is not budgeted separately.

Already cut from S3 to fit NFR-007: Interface filter and rating sort (stretch only). Cut order: S4, then capacity filter, extra polish. Never cut: layer boundaries, states and retry, cart limits and persistence, public URL, notes, human reviews.

## Risks and fallbacks
| Risk | Trigger | Fallback | Owner |
|---|---|---|---|
| Time box with 4 G3 plus G5 | S1 passes 31 min | Drop S4, reduce S3 to detail and search | Orchestrator |
| SDK 58 / React 19.3 API drift or web export failure | Export fails | Check versioned docs; export early in S1 | Developer |
| Vercel account, config or deep-route 404 | First deploy fails | Deploy after S2 to keep time to fix; static `dist` upload | release-engineer |
| Dependency or ESLint install fails | Install error | localStorage behind a storage adapter; report lint as not run | Developer |
| Scroll jank on phone | Observed in QA | Tune FlatList window, then FlashList with approval | Developer |
| API down during review | Fetch fails | Error state with retry; no bundled fake data | Developer |

## Definition of done
- [ ] Acceptance criteria observed, typecheck and export succeed.
- [ ] Critical browser flows tested and unresolved issues reported.
- [ ] Public production URL tested with fresh context.
- [x] Human approved spec and plan: G1 and G2 in chat, about 95 min remaining at G2

## Git execution plan
Mode: standard, serial. Base branch / SHA: main / df8c659. Integration: challenge/implementation. No worktrees, no push.

| Task ID | Requirement ID | Dependencies | Assigned agent | Allowed files | Parallelizable and why | Branch / worktree | Acceptance criteria | Status / SHA |
|---|---|---|---|---|---|---|---|---|
| S0 | NFR-006 | G2 | Orchestrator | harness files, docs, prompts, scripts, templates, config, .gitignore, .vercelignore (never ignored private files) | No: baseline for all tasks | challenge/implementation | Baseline commit contains no secrets or private files | TODO |
| S1 | FR-001, FR-002, FR-003, NFR-001, NFR-007, NFR-008 | S0 | Developer | src/domain/**, src/application/**, src/infrastructure/**, src/presentation/**, src/di/**, src/app/**, other src/** template files to remove, app.json, vercel.json, tsconfig.json, package*.json, eslint.config.js | No: creates shared contracts | challenge/implementation | SPEC FR-001..003, NFR-001, NFR-007, NFR-008 | TODO |
| S2 | FR-007, FR-008, FR-009 | S1 | Developer | src/**, package*.json | No: shares cards and types | challenge/implementation | SPEC FR-007..009 | TODO |
| S3 | FR-004, FR-005, FR-006, NFR-003 | S2 | Developer | src/** | No: shares screens | challenge/implementation | SPEC FR-004..006, NFR-003 | TODO |
| S4 | FR-010 | S3 | Developer | src/** | No: depends on detail | challenge/implementation | SPEC FR-010 | TODO |

Shared contracts and owner: domain entities, `CatalogRepository` (S1) and `CartRepository` (S2) ports, owned by developer. Integration order: S0 to S4. Time saved vs setup and verification: none expected, stay serial.

Publication: at the end the whole repo except README.harness.md (excluded locally in .git/info/exclude) is published to a new public remote, only with explicit human authorization at that moment and after a check for secrets and private files (including history). docs/BRIEF.md, docs/DEVLOG.md, docs/QA-REPORT.md, docs/REVIEW-LOG.md and delivery/ remain gitignored and unpublished.
