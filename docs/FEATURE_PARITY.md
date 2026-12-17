# Feature parity: website vs. native app

Status values: **Built** (code written and type-checked, backend route exists), **Partial** (some of the feature is missing), **Not built**, **Declined** (intentional, with reason). Nothing here has been run on a device or against a live server yet.

| Area | Website | App | Status | Notes |
|---|---|---|---|---|
| Catalogue, categories, search, pagination | Yes | Yes | Built | Public cache kept on device for offline browsing |
| Product detail, variants, fixed and weight-based quantity | Yes | Yes | Built | Weight is confirmed by staff after weighing |
| Reviews: list and submit | Yes | Yes | Built | Moderation decided on the server |
| Cart, coupons, server totals | Yes | Yes | Built | App never computes totals |
| Checkout (delivery or pickup, slots, address) | Yes | Yes | Built | Requires sign-in in the app |
| Guest checkout | Yes | No | Not built | Backend supports it; app does not yet offer it |
| Guest order tracking and M-Pesa payment | Yes | Yes | Built | Needs order number plus tracking code |
| M-Pesa STK and payment polling | Yes | Yes | Built | 202 is never shown as paid |
| Order history, detail, timeline, cancel, reorder | Yes | Yes | Built | |
| Invoice PDF | Yes | Yes | Built | Downloaded with bearer token; share sheet needs device check |
| Receipt PDF | Staff only (orders.view) | Staff only | Built | Customers get the invoice on both. The website does not offer a customer receipt |
| Address book | Yes | Yes | Built | |
| Profile edit and password change | Yes | Yes | Built | Other devices are signed out on password change |
| Payment history | Yes | Yes | Built | |
| Notification preferences | Yes | Yes | Built | |
| In-app notification inbox | Yes | Yes | Built | |
| Push notifications | n/a | Yes | Built | Needs EAS push credentials and MOBILE_PUSH_ENABLED |
| Realtime order updates | n/a | Yes | Built | Needs reachable Reverb server |
| Business account registration and status | Yes | Yes | Built | |
| Password reset | Yes | Yes | Built | Reset link opens the app when requested from the app |
| Home banners, testimonials | Yes | Yes | Built | Placement and content are managed in the website admin |
| Information pages and contact | Yes | Yes | Built | Only the pages listed by slug are shown |
| Staff dashboard and queues | Yes | Yes | Partial | First page of each queue only; pagination not built |
| Staff weighing, payment, dispatch, collection | Yes | Yes | Built | Permission-checked on every action |
| Staff low-stock and goods received | Yes | Yes | Built | |
| Staff reports (summary, daily, CSV export) | Yes (reports.view) | Yes | Built | Same figures and CSV files as the website |
| Suppliers and goods-received history | Yes (inventory) | Yes | Built | Add supplier, receive goods, history |
| Purchase orders | Not in the backend | No | Not built | There is no purchase-order model to show. Building one is a new feature, not parity |
| Stock list, valuation, manual adjustments, movement history | Yes (inventory.manage) | Yes | Built | Waste is recorded separately; adjustments are checked against reservations |
| Account closure | Not on the website | Yes | Built (default policy) | Sign-in disabled, tokens revoked, orders kept for accounting. Personal data is not erased |
| Offline cart or checkout | n/a | No | Declined | Orders and payments always need the server |
| Dark mode | Partial | No | Declined | Not maintained across screens yet |
| Localisation | Not on the website | English and Kiswahili across the app | Built, pending native review | Kiswahili text is in src/i18n/swahili.ts and needs a native speaker to review it. |
| Universal links | n/a | No | Not built | Needs the production domain and association files |
| Accessibility | n/a | Labels and roles in code | Not verified on device | Screen-reader testing on Android and iOS has not been done |

## Open items before release

1. Run the app on Android and iOS devices against a staging API.
2. Run `php artisan migrate` on each environment (device_tokens table).
3. Configure EAS, push credentials and store listings as in `docs/STORE_SETUP.md`.
4. Update `docs/api/openapi.yaml` for the endpoints in `docs/react-native.md`.
