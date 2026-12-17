# EAS configuration

`mobile/eas.json` defines three profiles:

| Profile | Purpose | Distribution | Environment |
|---|---|---|---|
| `development` | Development client | internal | development |
| `preview` | Staging testing | internal, channel `preview` | staging |
| `production` | Store release | store, auto-increment | production |

- Replace the `REPLACE-WITH-…` URLs in `eas.json` with the real staging and production API hosts before building.
- `app.json` uses `runtimeVersion: { policy: "appVersion" }`, so over-the-air updates (`eas update`) reach only builds with a matching app version.
- Run `npx eas-cli@latest init` once to create the project and fill `extra.eas.projectId`. Without it, push tokens cannot be issued.
- Secrets (Expo access token, service keys) go into EAS secrets, never into `EXPO_PUBLIC_*`.
