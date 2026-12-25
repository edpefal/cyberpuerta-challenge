# DESIGN — mobile-first
Status: APPROVED at G2 (nothing observed yet) | Tags: [S1] catalog + states, [S2] cart, [S3] detail + exploration, [S4] deep link
## Audience and main task
Shopper on a phone browser: scan SSDs, compare capacity, price and stock, add to cart, check subtotal. UI copy es-MX. Tech-store feel: dense, clean, price-led.
## Tokens (semantic, system font, no new dependencies)
Theme follows the system through `useColorScheme()`; no manual toggle; unknown scheme = light. Components use token names only, never raw hex.
| Token | Light | Dark | Use |
|---|---|---|---|
| bg / surface / raised | #F4F6F8 / #FFFFFF / #FFFFFF | #0E1116 / #171B22 / #222834 | screen / cards, header, footers / option panel, fields |
| text / muted | #101828 / #475467 | #F2F4F7 / #A8B1BF | content / SKU, meta |
| primary / onPrimary | #0B57D0 / #FFFFFF | #8AB4FF / #0B1220 | buttons, links, active chip, badge, focus ring |
| success | #067647 | #5FD39A | in stock |
| warning / warningBg | #93370D / #FFFAEB | #F5B94D / #2B210F | "Quedan N", simulation and reconcile banners |
| danger / dangerBg | #B42318 / #FEF3F2 | #FF9A92 / #2E1816 | "Agotado", errors |
| divider / control | #E4E7EC / #667085 | #2A303B / #78839A | card edges / field, chip and stepper borders |
| skeleton / imageWell | #E4E7EC / #FFFFFF | #2A303B / #FFFFFF | loading blocks / behind product images |
- Calculated contrast: text pairs >= 5.3:1 light and >= 6.8:1 dark; control borders >= 4.5:1 on bg and surface in both (dark on raised is 3.9:1, above the 3:1 non-text minimum).
- Images stay on a white well in dark too (inset 8px, radius 8): the photos likely have white backgrounds, and no tint or dimming keeps products true. Verify with real API images in S1.
- Banners put body text in `text` or the matching warning/danger token on its own Bg. Skeletons are static blocks on surface.
- System chrome: `<StatusBar style="auto" />`; navigator theme and root/document background use `bg` so dark has no white flash or overscroll; web sets `color-scheme` to match. `app.json` already has `userInterfaceStyle: "automatic"`.
- Spacing 4/8/12/16/24. Radius: card 12, control 8, chip pill. Cards use a 1px divider, no shadow.
- Type: screen title 22/28 700; price 18/24 700 tabular; detail price 28/34 700; body 16/24; card title 14/20 (2 lines, fixed height); meta 12/16. Let OS font scaling apply; fixed heights use minHeight.
- Money: `Intl.NumberFormat('es-MX', {style:'currency', currency:'MXN', maximumFractionDigits:0})`.
## Screens
| Screen | IDs | Primary action | Hierarchy |
|---|---|---|---|
| Catalog `/` [S1] | FR-001..005 | Find and add | Header, banner, controls, count, grid |
| Detail `/producto/[id]` [S3] | FR-006, FR-010 | Agregar al carrito | Image, title, price, stock, rating, attributes, sticky button |
| Cart `/carrito` [S2] | FR-007..009 | Adjust quantities | Notice, lines, sticky subtotal |
Catalog
- [S1] Sticky header 56px: "Tienda" left. [S2] cart icon right with count badge (hidden at 0), label "Carrito, 3 artículos".
- [S3] Under header: search field 44px ("Buscar por nombre o SKU", clear button); one horizontal chip row: "En stock", "Capacidad", "Ordenar". Capacidad and Ordenar open an inline option panel (Relevancia / Precio: menor a mayor / mayor a menor; no custom modal). Active chips filled primary; "Limpiar filtros" when any is active.
- [S1] Count: "247 productos"; while pages load "100 de 247 cargados". [S3] with query: "12 resultados", plus "(cargando más…)" while partial.
- [S1] Card: 1:1 image (contain, white, max 160px), title, price, stock line. [S2] "Agregar" button, full width, 44px, pinned to card bottom. The add button does not exist in S1.
- [S3] Card press opens detail; the add button is a sibling, never nested in the card pressable. Back keeps scroll, search and filters.
Detail [S3]
- 48px back ("Volver al catálogo"), image max 320px on white (do not upscale further), title, SKU muted. Struck list price only if discounted. Rating "4.5 de 5 (12)" only if total>0. Attributes as label/value rows. Bottom bar: "Agregar al carrito", then "En tu carrito: 2 · Ver carrito".
- [S4] "Compartir" in header; confirmation "Enlace copiado". "Producto no encontrado" + "Ir al catálogo".
Cart [S2]
- Line: 72px image, title (2 lines), unit price, stepper (44px − qty +), "Quitar" as text button, line total right. At qty 1, − is disabled; removal is only via "Quitar".
- Sticky footer: "Subtotal (3 artículos)" and amount. No checkout button (out of scope).
- Empty: "Tu carrito está vacío" + "Ver catálogo".
## Responsive
- 360x800: padding 12, gap 8, 2 columns (~164px cards). 390x844: padding 16, gap 12, 2 columns (~173px).
- 1440x900: content centered, max 960; 4 columns at width >= 900, 3 at 600..899. Detail and cart max 640. Set FlatList `key` when column count changes.
- One vertical scroll per screen; no horizontal page scroll. Footers respect safe-area insets.
## State coverage
| State | Treatment and copy | Slice |
|---|---|---|
| Loading | 6 static skeleton cards, same size as real ones; announced "Cargando productos" | S1 |
| Empty catalog | "No hay productos por ahora" + "Reintentar" | S1 |
| Error | "No pudimos cargar el catálogo. Revisa tu conexión." + "Reintentar" | S1 |
| Later page fails | Keep items; footer "No se cargaron todos los productos" + "Reintentar" | S1 |
| Simulation | warningBg strip "Simulación: lenta / vacía / error" + "Salir de la simulación" | S1 |
| Image missing | Neutral well with "Sin imagen" | S1 |
| Stock | "Disponible" success; "Quedan N" (1..3, "Queda 1") warning; "Agotado" danger, image at 50% opacity | S1 |
| Sold out add | Disabled button reads "Agotado" | S2 (card), S3 (detail) |
| Stock limit | + disabled; "Máximo disponible: N"; card button reads "Límite alcanzado" | S2 |
| Reconcile | Dismissible notice listing changes: "Actualizamos tu carrito: precio o existencias cambiaron"; sold-out lines flagged "Agotado, no cuenta en el subtotal", with "Quitar" | S2 |
| No matches | "Sin resultados para «x»" + "Limpiar búsqueda y filtros" | S3 |
## UX improvements from Impeccable critique (proposed)
| Slice | Change | Est. |
|---|---|---|
| S1 | Semantic tokens + light/dark from system, including status bar and root background | 1.5 min |
| S1, then all | Every pressable has default, pressed (opacity 0.7), focus and disabled states, via one shared button | 0.5 min |
| S1 | Card meta line "1 TB · SATA III" (from attributes, omitted if missing) so SSDs compare without opening; needs G2 OK | 0.5 min |
| S2 | Badge and subtotal use tabular digits and do not shift layout when they change | 0.2 min |
| S3 | Active chip shows its value ("Capacidad: 1 TB"); capacities sorted by size in a wrapping grid; sort is a single-select list | 1 min |
Total estimate <= 4 min (3.7). Cut first: card meta line. Kept out: theme toggle, modals, undo, animations. Native-feel rules: stack header/back and edge swipe stay system default.
## Feedback [S2]
On add: button shows "Agregado ✓" for ~1.2 s, badge count updates, polite live region says "Agregado al carrito". No toast library or required animation; respect reduced motion.
## Accessibility
- All targets >= 44x44 with >= 8px between stepper buttons. Text contrast >= 4.5:1 and control borders >= 3:1 (token targets; verify in browser).
- Never color alone: stock, active filters and errors carry text. Disabled state has a text reason.
- Labels include product: "Agregar {título} al carrito", "Aumentar cantidad de {título}", "Quitar {título}". Chips expose selected/expanded state. Search has an accessible name, not only a placeholder.
- Web: visible 2px `primary` focus ring with 2px offset on both themes (on the white image well it sits outside the card); tab order header, controls, grid; Enter/Space activate; Escape closes option panel; keep focus sensible after removing a cart line.
## QA plan (screenshots at 360, 390, 1440)
Check each in light and dark (emulate `prefers-color-scheme`). S1: three simulate modes, offline retry, 247 reachable. S2: add to limit, badge = subtotal lines, reload. S3: keyboard pass, back keeps state. S4: cold valid and unknown id.
## Review evidence
None yet. Record path, viewport, observation, severity and proposed fix per finding.
