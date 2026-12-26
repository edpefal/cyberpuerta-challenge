# Mini tech store

Mobile-first catalog and cart built with Expo SDK 58, React Native 0.88, expo-router and TypeScript. Shipped as a static web export on Vercel: https://cyberpuerta-challenge.vercel.app. Native builds are untested.

UI copy is Spanish (es-MX). Code and comments are English.

## Expo changes between SDKs

Do not rely on memory for Expo, EAS or React Native APIs. Check `expo` in `package.json`, then read `https://docs.expo.dev/versions/v<major>.0.0/` or follow https://docs.expo.dev/llms.txt.

## Architecture

Clean architecture. Depend on ports, not implementations.

| Folder | Holds | May import |
|---|---|---|
| `src/domain` | Entities, pure rules, ports (`CatalogRepository`, `CartRepository`, `ProductSharer`) | Nothing outside itself: no React, Expo, `fetch` or storage |
| `src/application` | Use cases | `domain` |
| `src/infrastructure` | HTTP, AsyncStorage and sharing adapters | `domain` |
| `src/presentation` | Screens, components, providers, theme | `application`, `domain` |
| `src/di/container.ts` | Composition root, the only importer of `infrastructure` | Everything it wires |
| `src/app` | Thin expo-router routes: `/`, `/carrito`, `/producto/[id]` | `di`, `presentation` |

## Product rules

- The catalog API only paginates (`?page&pageSize`), so the whole catalog is loaded and search, filters and sort run on the client. Requests use `cache: 'no-cache'` because the API allows one hour of caching and stock must not be stale.
- A product missing from the catalog counts as unavailable only when the catalog is complete (`isCompleteCatalog`). Stock of products that did arrive always applies.
- Simulated states (`?simulate=slow|empty|error`) never modify the cart.
- `asyncRoutes` is disabled on web so that opening a screen does not need the network.
- Theme follows the system. Take colors from `src/presentation/theme.ts`; contrast is covered by `tests/presentation/theme.test.ts`.

## Commands

```bash
npx expo install <package>   # never npm/yarn add
npx expo start --web
npx tsc --noEmit
npx expo lint
npm run test:unit            # Jest (jest-expo)
npm run test:e2e             # web export + Playwright against a mocked API
```

Run typecheck, lint and unit tests before declaring a task done; run e2e when a user flow changes. `ios/` and `android/` are generated: configure native behavior in `app.json`.

## Known limitations

- While pages 2 and 3 load, the cart can briefly exceed the stock of their products.
- Two open tabs overwrite each other's cart, and a failed cart save is not reported.
- No offline support.
- Native share sends an app-scheme link, not the web URL.

## Workflow

Work is gated by human review. Follow `docs/CONTROL.md`; never commit, push or deploy without explicit approval. `docs/BRIEF.md`, the working logs and `delivery/` are private and stay out of Git.
