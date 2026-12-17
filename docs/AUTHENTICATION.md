# Authentication

- **Accounts:** Sanctum personal access tokens issued by `/auth/login` and `/auth/register`. The app stores the token with `expo-secure-store` (`src/storage/secureStorage.ts`).
- **Sign out:** the app calls `/auth/logout` (which revokes the token on the server), clears the secure store and the query cache.
- **Password change:** `PATCH /customer/password` checks the current password and revokes every other token, so other devices must sign in again. The current device stays signed in.
- **Password reset:** the app calls `/auth/forgot-password` with `client: "mobile"`. For that request the server sends a reset link that opens `kukufresh://reset-password?token=…&email=…` (window 15 minutes, configured in `config/mobile.php`). Website requests keep the web link.
- **Guests:** no account. A guest cart uses `X-Cart-Token`. A guest order uses the order number plus `X-Tracking-Token`, which is stored in the secure store for that device.
- **Staff:** the account must be staff; each action is checked against permissions in `config/permissions.php`. The app hides actions the server did not list in `available_actions`, but the server re-checks every request.
