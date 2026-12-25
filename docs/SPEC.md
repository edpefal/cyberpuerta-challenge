# SPEC — Mini e-commerce app (catalog and cart)
Status: APPROVED | Human approval: G1 APPROVED
Source: docs/BRIEF.md (private; sanitized summary here)

## Objective and users
Mobile-first React Native shop for technology products. User: a shopper on a phone browser. Reviewers open the public URL, then discuss the code.

## Constraints and exclusions
- 2 h total including publishing (brief). Assessment mode; about 104 min remained when this was drafted.
- React Native (Expo SDK 58, expo-router, TypeScript). Public production URL, free, openable from a phone.
- Out of scope: checkout, payment, accounts, backend of our own, favorites, i18n, cart sharing, native APK.

## Verified data facts (probed by the orchestrator)
- `GET https://www.cyberpuerta.mx/api-internal/hiring/catalog?page&pageSize`; CORS `*`; pageSize 1..100 (101+ returns 400).
- 247 items; `meta {page,pageSize,total,totalPages}`. One page of 100 is ~59 KB in ~0.3 s; all 3 are ~200 KB.
- No documented search/filter/sort params. No single-product endpoint (`/catalog/{id}` returns 404).
- Item: id, title, sku, price int, listPrice int, discountPercent (0 on 246), stock 0..4950 (69 at 0, 32 at 1..3), picture URL (~8 KB), rating {global,total} (total>0 on 112), attributes [{title,value}]: Capacidad, Interface, Factor de Forma (247), read/write speed (245). Values are free text with inconsistent spacing. All are SSDs/disks.
- `simulate=empty` 200 with total 0; `simulate=error` 500 `{error:{message}}`; `simulate=slow` ~3 s.

## Requirements
| ID | Priority | Source / requirement | Acceptance criteria (observable) |
|---|---|---|---|
| FR-001 | P0 | "Mostrar los productos del catálogo" | Given the app opens, then products show image, title, price and availability; all 247 are reachable with no duplicates |
| FR-002 | P0 | Communicate loading and no results | Slow response shows a loading skeleton; `empty` shows an empty message, not a blank screen; a search/filter with no match offers to clear it |
| FR-003 | P0 | Communicate failure, with retry | On HTTP 500 or offline, a Spanish error and "Reintentar" appear; pressing it refetches. A failed later page keeps loaded items and can be retried |
| FR-004 | P0 | Clear, intuitive mobile exploration | Scrollable 2-column list at 390 px; touch targets at least 44 px; product opens a detail and back keeps scroll, search and filters |
| FR-005 | P1 | Search, filters, sort (left to our judgment) | Search by title/SKU ignoring case and accents; filter by Capacidad and in stock; sort by price; result count updates. Stretch if time allows: Interface filter, rating sort |
| FR-006 | P1 | Product detail (left to our judgment) | Shows large image, price (list price struck through only if discounted), stock, rating only if total>0, attributes, add to cart |
| FR-007 | P0 | "Agregar, quitar y cambiar cantidades, con el subtotal siempre actualizado" | Add, increment, decrement and remove work; subtotal equals sum of price x qty after every action; cart count badge matches |
| FR-008 | P0 | "El carrito se conserva si el usuario cierra y vuelve a abrir la app" | Reload or close and reopen the tab: same lines and quantities; corrupt stored data yields an empty cart, not a crash |
| FR-009 | P0 | Respect inventory; sold-out clearly shown | Qty never exceeds stock (+ disabled at limit); stock 0 shows "Agotado" in list and detail with add disabled |
| FR-010 | P2 | Optional extra: link that opens a product directly, including nonexistent | Opening `/producto/<id>` cold shows that product; unknown id shows "Producto no encontrado" with a link to the catalog; "Compartir" shares or copies the link |
| NFR-001 | P0 | App feels fluid with 200+ products | Virtualized list; scrolling the full catalog on a phone shows no visible freezes; typing in search stays responsive |
| NFR-002 | P0 | Public production URL, free, usable from a phone | URL opens in an anonymous mobile browser; reload on a deep route does not 404 |
| NFR-003 | P1 | Feels like a real store, not a generic list | Consistent visual style, es-MX currency, stock urgency ("Quedan N") for 1..3, add-to-cart feedback; judged at G3 |
| NFR-004 | P1 | Code quality, reviewed in next stage | Strict TypeScript, typecheck and lint clean, data/cart logic separated from screens |
| NFR-005 | P1 | Explain decisions and errors found in AI output | Notes list decisions, trade-offs, at least the AI errors actually observed, and limitations |
| NFR-006 | P0 | Deliverables | (1) public URL (2) notes text; public repo is only a suggested tool in the brief; video only if behavior differs outside a device (not expected for web) |
| NFR-007 | P0 | Human G1: "Usa clean architecture, y prefiere abstracciones en lugar de implementaciones concretas" | (a) Domain (entities, pure rules, ports) imports nothing from React, React Native, Expo, `fetch` or storage libraries; (b) application use cases depend only on domain; (c) concrete adapters (HTTP catalog repository, AsyncStorage cart repository, share) live in infrastructure and are wired in one composition root; (d) presentation consumes use cases and ports, never concrete adapters. Checked by import search at each G3 |
| NFR-008 | P1 | Human, added after G1 approval: "añade un tema oscuro pero para que cuando el sistema del usuario este en oscuro tambien pueda verse bien" | App follows the system light/dark setting and is legible in both (text contrast >= 4.5:1); no manual toggle |

Evaluation criteria (brief): UX and product judgment; performance with the full catalog; code quality; judgment about AI use.

## Assumptions / open questions (G1 decisions)
| ID | Question or ambiguity | Recommendation | Risk if wrong | Human decision |
|---|---|---|---|---|
| Q-001 | Load all client-side vs infinite scroll with server pagination | Load all: page 1 (pageSize 100) renders first, then 2 and 3 in background; search/sort note partial results until complete | Would not scale to very large catalogs | Approved as recommended (G1) |
| Q-002 | Optional extra: deep link, image transition, or none | Deep link to product (not cart), only after P0/P1 | Time | Approved as recommended (G1) |
| Q-003 | Exploration scope | Search, price sort, filters by capacity and stock, detail; Interface filter and rating sort only if time allows (trimmed to fit NFR-007); no categories | Time | Approved as recommended (G1) |
| Q-004 | Persisted cart vs changed stock/price on reopen | Store snapshot; after fetch refresh price, clamp qty to stock, keep sold-out lines flagged and excluded from subtotal, show a notice | Silent wrong totals | Approved as recommended (G1) |
| Q-005 | How reviewers trigger simulate modes on the public URL | `?simulate=slow|empty|error` on the app URL, forwarded to the API, with a visible banner and "Salir de la simulación" | Hidden states are hard to verify | Approved as recommended (G1) |
| A-001 | Currency and unit not stated | MXN, integers are whole pesos, `price` is the selling price | Wrong prices | Approved as recommended (G1) |
| A-002 | UI language not stated | Spanish (es-MX) | Low | Approved as recommended (G1) |
| A-003 | "Close and reopen the app" for a web delivery | Same browser, local storage; no cross-device sync | Low | Approved as recommended (G1) |
| A-004 | Rating scale not stated | 0..5 | Misleading stars | Approved as recommended (G1) |

Brief ambiguities: notes format/length is defined in a separate question we have not seen; the meaning of "app" for web versus APK (we deliver web).

## Data and edge cases
- Stale or no network with a stored cart: cart renders from the snapshot; reconcile when data arrives. Do not reconcile against an empty or failed or simulated response.
- Deduplicate by id; tolerate missing attributes, image load failure (placeholder), rating total 0.
- Unknown-product state is decided only after all pages load; a load error shows retry instead.

## Acceptance gate
- [x] All explicit requirements mapped; no unapproved extra scope.
- [x] Human reviewed assumptions and priorities.
Approved by / time: human in chat ("Aprobado"), 2026-12-25, about 103 min remaining
