# Deployment

## Backend (Laravel)

1. Deploy the Laravel code with the new controllers and routes.
2. Set the environment variables in `ENVIRONMENT_CONFIGURATION.md`.
3. Run `php artisan migrate` (adds `device_tokens`).
4. Run `php artisan route:list --path=api/v1` and confirm the mobile routes are listed.
5. Start Reverb (`php artisan reverb:start`) behind TLS if realtime is wanted.
6. Confirm the M-Pesa callback URL is reachable from Safaricom.

## App

1. Set the staging and production URLs in `eas.json` and the `.env` values.
2. `eas build --profile preview` for staging testers.
3. Test the checklist below on at least one Android and one iOS device.
4. `eas build --profile production`, then `eas submit`.

## Device checklist

- Sign up, sign in, sign out; password reset from an email link on the phone.
- Browse, search, add to cart, coupon, guest checkout, M-Pesa payment, order tracking.
- Invoice download and share.
- Push notification arrives and opens the order.
- Staff: queue loads, pagination, weighing, goods receipt.
- Offline: catalogue still shows after the network is off.
