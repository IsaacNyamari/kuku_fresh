# Mobile architecture

- **Framework:** Expo SDK 58, Expo Router (routes in `src/app`), React Native 0.88, strict TypeScript. Native code only; no WebView or PWA.
- **Source of truth:** Laravel. The app displays prices, totals, availability and statuses that the server returns. It never calculates money or weights.
- **Data:** TanStack Query for server state. Zustand holds the session (token, cart token, user). Public catalogue and content may be cached on disk (`src/query/persist.ts`); personal data is never cached.
- **Secrets:** Tokens live in `expo-secure-store`. `EXPO_PUBLIC_*` values are public and hold no secrets.
- **Realtime:** Pusher-protocol client to Reverb (`src/realtime`). Events only trigger refetches.
- **Push:** Expo push tokens registered with `/devices` (`src/notifications/push.ts`).

## Layout

| Path | Purpose |
|---|---|
| `src/app` | Screens (Expo Router). `(tabs)` holds Home, Shop, Cart, Account |
| `src/api` | Axios client, typed endpoint wrappers, shared types |
| `src/features` | Hooks per domain (auth, catalogue, cart, checkout, orders, reviews, network) |
| `src/components` | Shared UI (buttons, fields, cards, states, offline banner) |
| `src/realtime`, `src/notifications` | Reverb and push |
| `src/storage` | Secure storage for tokens and guest tracking codes |
| `src/config/env.ts` | Build-time configuration checks |

## Rules the code follows

- Mutations are never retried automatically. Checkout uses one `Idempotency-Key` per attempt.
- A 202 from payment start is shown as "waiting for M-Pesa", never as paid. Payment status is polled.
- Guest access uses the order number plus the `X-Tracking-Token` returned at checkout.

## Localisation

English strings are the keys. Kiswahili translations live in `src/i18n/swahili.ts` and are looked up by the English text. `t(text)` in `src/i18n/index.ts` returns the Kiswahili text when the language is Kiswahili, and English otherwise. The choice is stored on the device and starts from the phone language. To add a string, wrap it in `t()` and add its Kiswahili entry. Kiswahili needs review by a native speaker before release.
