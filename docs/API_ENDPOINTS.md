# API endpoints used by the app

The full list with request bodies is in `docs/api/openapi.yaml` in the Laravel project. The summary below is what the app calls.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/forgot-password` (`client: mobile`), `POST /auth/reset-password` |
| Catalogue | `GET /categories`, `GET /products`, `GET /products/featured`, `GET /products/{slug}`, `GET /products/{slug}/availability`, `GET /products/{slug}/reviews`, `POST /products/{slug}/reviews` |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH|DELETE /cart/items/{id}`, `POST|DELETE /cart/coupon`, `DELETE /cart` |
| Checkout | `GET /checkout/delivery-zones`, `…/{zone}/slots`, `GET /checkout/pickup-locations`, `…/{location}/slots`, `POST /checkout/summary`, `POST /checkout` (Idempotency-Key) |
| Orders | `GET /orders`, `GET /orders/{order}`, `…/track`, `…/cancel`, `…/reorder`, `…/payment-requirements`, `…/payments` (POST start, GET list), `…/invoice` |
| Payments | `GET /payments`, `GET /payments/{reference}` |
| Guest orders | `GET /guest-orders/{n}/track`, `POST /guest-orders/{n}/payments`, `GET /guest-orders/{n}/payments/{ref}` (X-Tracking-Token) |
| Account | `GET|PATCH /customer/profile`, `PATCH /customer/password`, `GET|PUT /customer/notification-preferences`, `GET|PUT /customer/business` |
| Addresses | `GET|POST /addresses`, `GET|PUT|DELETE /addresses/{id}` |
| Content | `GET /content/banners`, `GET /content/pages/{slug}`, `GET /content/testimonials`, `GET /content/brand` |
| Inbox | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read-all`, `POST /notifications/{id}/read` |
| Devices | `POST /devices`, `DELETE /devices` |
| Realtime | `POST /broadcasting/auth` |
| Staff | `GET /staff/dashboard`, `GET /staff/orders`, `GET /staff/orders/{n}`, fulfilment actions, `POST /staff/orders/{n}/assign-rider`, `POST /staff/orders/{n}/collect`, `GET /staff/riders`, `GET /staff/inventory/low-stock`, `POST /staff/inventory/receive`, weights and finalize |

Business rules (prices, stock, slots, coupons) are enforced by Laravel. A rejected action returns a 422 with a message.
