# Kuku Fresh Zone: mobile app (Expo, Android and iOS)

Native React Native app (Expo Router, TypeScript) that talks to the existing Laravel API at `/api/v1`. Laravel is the single source of truth for prices, stock, carts, discounts and totals. The app displays server values and never computes them.

## Status

| Area | Status |
|---|---|
| Project setup (Expo SDK 58, Expo Router, strict TypeScript) | Done |
| Configuration (dev/production URL checks) | Done |
| API client (auth header, guest cart header, error normalisation, no retry on mutations) | Done |
| Secure token and cart-token storage (expo-secure-store) | Done |
| Registration, login, sign-out (token revoked server-side) | Done |
| Home (featured products, categories) | Done |
| Shop (search with debounce, category filter, pagination) | Done |
| Product details (variants, fixed quantity, weight-based grams, storage and preparation info) | Done |
| Cart (quantity and weight edits, remove, coupon apply/remove, server totals) | Done |
| Account (profile summary, orders link, sign out) | Done |
| Checkout: delivery or pickup, zone/slot selection, saved or new address, server totals, idempotent order placement | Done (requires sign-in) |
| M-Pesa: STK request from order screen, polling until the verified payment status | Done |
| Order history, order detail, timeline, cancel and reorder | Done |
| Guest checkout | Not in the app yet (sign-in required to place an order). Guests can track an order and pay for it with the tracking code from checkout |
| Guest order tracking and M-Pesa payment (X-Tracking-Token, order number plus code) | Done in app and API |
| Address book (list, add, edit, delete, default) outside checkout | Done |
| Business account: registration details and approval status | Done |
| Password reset: forgot-password screen, reset link opens the app (kukufresh://reset-password) | Done (server flag is per request, 15 min window) |
| Push: Expo token registration, generic order notifications, tap opens the order | Done in app and API; needs EAS push credentials and MOBILE_PUSH_ENABLED |
| Realtime: Reverb private channels for the account and staff orders, refresh on foreground | Done in app and API; needs a reachable Reverb server |
| Staff area by permission: dashboard, queues, preparation, weighing, payment, dispatch, collection, low stock | Done in app and API (permission-checked server side) |
| Product reviews: approved list, signed-in submit (moderation on the server) | Done in app and API |
| Invoice PDF: authorised download from Laravel, then system share sheet | Done in app and API (needs a device to verify sharing) |
| Home banners and testimonials, information pages, contact details (all from Laravel) | Done in app and API |
| Account: edit name and phone, change password (other devices signed out), payment history | Done in app and API |
| Notification inbox (list, unread count, mark read) and notification preferences | Done in app and API |
| Offline: public catalogue and content cached on device; orders and payments need a connection | Done (cache excludes personal data) |
| Staff goods received into stock (batch, quantity, expiry, cost) | Done in app and API (inventory.manage permission) |
| Account closure (password and CLOSE; refused while orders are open; order records kept) | Done in app and API (default policy) |
| Localisation: English and Kiswahili across the app | Done in code. Kiswahili needs native review |
| Staff reports (period summary, daily totals, CSV export) and purchasing (suppliers, goods-received history) | Done in app and API. Purchase orders are not in the backend |
| Staff documents: receipt, packing slip, invoice (PDF) | Done in app and API |
| Stock management: list, valuation, adjustments (waste flag), movement history | Done in app and API |
| Accessibility labels and roles in code | Done in code. Not checked with a screen reader on a device |
| EAS build profiles, store configuration and setup guide | Done as configuration (docs/STORE_SETUP.md). Not built or submitted |

Nothing has been run on a device or simulator yet, and no tests have been run, per the project rules. Type-checking (`npm run typecheck`) and `npx expo-doctor` pass.

## Setup

```powershell
cd mobile
npm install
Copy-Item .env.example .env
npm start
```

Set `EXPO_PUBLIC_API_URL` in `.env` for your environment:

- Laravel on your computer, Android emulator: `http://10.0.2.2:8000/api/v1`
- Physical phone: `http://<your-computer-LAN-IP>:8000/api/v1` (start Laravel with `php artisan serve --host=0.0.0.0`)
- Realtime: set `EXPO_PUBLIC_REVERB_KEY` (same as `REVERB_APP_KEY`), host, port and scheme.
- Production: `https://<your-domain>/api/v1`. Builds with `EXPO_PUBLIC_APP_ENV=production` refuse to start on a non-HTTPS URL.

`EXPO_PUBLIC_*` values are bundled into the app. They are public configuration only. Daraja and other secrets stay on Laravel.

## Structure

```
src/
  app/              Expo Router routes (tabs, product/[slug], login, register)
  api/              Axios client, typed endpoints, response types, query client
  features/         Data hooks per domain (auth, catalogue, cart)
  store/            Zustand session store (token, user, guest cart token)
  storage/          expo-secure-store wrapper
  components/       Shared UI and product card
  format/           KES and kg formatting only (no money maths)
  config/           Environment resolution
  theme/            Brand colours and spacing
```

## Backend contract used

- Guests send `X-Cart-Token`. The token comes back in every cart response and is stored securely. Login merges the guest cart into the account cart.
- Authenticated requests send `Authorization: Bearer <Sanctum token>`.
- Cart prices, stock and totals come from `/cart`, `/cart/items`, `/cart/coupon`. Estimates on weight-based lines are labelled as estimates; the final amount is set by Laravel after weighing.
- Validation errors (422) show the backend message and field messages on the form.

## Backend changes (this release)

- New: `ContentController`, `ReviewController`, `InvoiceController`, `NotificationInboxController`, `CustomerPasswordController`, `GuestOrderController`, `/staff/inventory/receive`, and matching routes. New: `device_tokens` table and migration, `/devices` endpoints, `/broadcasting/auth` for bearer clients, the `/staff/*` mobile API, `config/mobile.php`, `PushService`, `MobileResetLinks`.
- Changed: `NotificationDispatcher` (sends generic push for customer orders), `AuthController::forgotPassword` (optional `client: mobile`), `AppServiceProvider` (registers the reset-link helper), `routes/channels.php` (no session needed for API requests), `routes/api.php`.
- Run `php artisan migrate` before using push. Full endpoint table: `docs/react-native.md`.

PHP files were syntax-checked with `php -l`. The app has not been run against a live server.

## Store and build

See [docs/STORE_SETUP.md](docs/STORE_SETUP.md) for EAS, signing, push credentials and store submission. Build profiles are in `eas.json`.
