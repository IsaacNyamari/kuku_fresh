# Environment configuration

## Mobile app (`mobile/.env` locally, EAS profile env in production)

| Variable | Example | Notes |
|---|---|---|
| `EXPO_PUBLIC_APP_ENV` | `development`, `staging`, `production` | Shown in the account footer |
| `EXPO_PUBLIC_API_URL` | `https://staging.example.com/api/v1` | Release builds must use HTTPS |
| `EXPO_PUBLIC_REVERB_KEY` | (public Reverb app key) | Leave empty to disable realtime |
| `EXPO_PUBLIC_REVERB_HOST` | `ws.example.com` | |
| `EXPO_PUBLIC_REVERB_PORT` | `443` | |
| `EXPO_PUBLIC_REVERB_SCHEME` | `https` | `http` only for local tests |

Copy `.env.example` to `.env` for local work. Everything with `EXPO_PUBLIC_` is visible in the built app.

## Laravel (`.env` on the server)

| Variable | Purpose |
|---|---|
| `MOBILE_PUSH_ENABLED` | `true` to send push notifications |
| `EXPO_PUSH_ENDPOINT` | Defaults to the Expo push endpoint |
| `EXPO_ACCESS_TOKEN` | Secret. Only if Expo enhanced security is on |
| `MOBILE_RESET_URL` | Defaults to `kukufresh://reset-password` |
| `REVERB_*`, `BROADCAST_CONNECTION` | Reverb server settings |
| `REVIEWS_AUTO_APPROVE` | `false` keeps new reviews pending |
| `BRAND_*` | Name, tagline, support email and phone shown in the app |
