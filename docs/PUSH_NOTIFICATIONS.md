# Push notifications

- After sign-in the app asks for permission, gets an Expo push token (needs the EAS project id in `app.json`), and registers it with `POST /devices` (platform `ios` or `android`).
- Sign-out calls `DELETE /devices` for that token.
- The server sends via the Expo push service only when `MOBILE_PUSH_ENABLED=true`. Set `EXPO_ACCESS_TOKEN` if the Expo account uses enhanced security.
- Payloads are generic (for example "There is an update to your order KFZ…"). No prices, phone numbers or addresses go in a push.
- Tokens that Expo reports as `DeviceNotRegistered` are removed from `device_tokens`.
- Tapping a notification opens the order screen.

## Setup needed outside the code

- Android: FCM v1 service account uploaded to EAS.
- iOS: APNs key uploaded to EAS.
- Run `php artisan migrate` for the `device_tokens` table.
See `STORE_SETUP.md` for the steps.
