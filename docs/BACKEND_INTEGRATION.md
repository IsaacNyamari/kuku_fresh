# Backend integration

The app talks only to the versioned API under `/api/v1` (see `API_ENDPOINTS.md`).

- Base URL comes from `EXPO_PUBLIC_API_URL`. Release builds refuse a missing URL and require HTTPS.
- Requests send `Authorization: Bearer <token>` when signed in and `X-Cart-Token` for guest carts. The cart token is saved from the `cart_token` field of responses.
- Validation errors (422) map field names to messages. Other errors show the server message. A 401 signs the user out when a token was in use.
- Money is integer KES cents and weights are integer grams. Formatting happens only in `src/format/money.ts`.
- Backend changes for the app are listed in `mobile/README.md` and `docs/react-native.md` in the Laravel project.

## Verifying the connection

Once Laravel runs with the migration applied, sign in from the app, open the home screen (it loads banners and categories from the API), and open an order. Any mismatch appears as an error on that screen; there is no hidden fallback data.
