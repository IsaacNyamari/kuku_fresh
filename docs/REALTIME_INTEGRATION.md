# Realtime (Reverb)

- The app connects with `pusher-js` to Laravel Reverb using `EXPO_PUBLIC_REVERB_KEY`, `EXPO_PUBLIC_REVERB_HOST`, `EXPO_PUBLIC_REVERB_PORT` and `EXPO_PUBLIC_REVERB_SCHEME`. With no key set, realtime stays off and the app relies on refetching.
- Channel authorisation: `POST /api/v1/broadcasting/auth` with the bearer token.
- **Customers** subscribe to `private-App.Models.User.{id}` and handle `BroadcastNotificationCreated`.
- **Staff** also subscribe to `private-staff.orders` and handle `order.placed`, `order.status.changed` and `order.payment.received`.
- Events only invalidate queries. The app refetches from the API, so a dropped event is not a data loss.
- The app refreshes on foreground, and the order screen polls while open.

Requirement: a Reverb server reachable from the device on the configured host, with TLS for release builds.
