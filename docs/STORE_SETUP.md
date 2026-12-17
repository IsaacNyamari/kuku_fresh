# Store and build setup (Android and iOS)

This file lists the steps only you can do, because they need your accounts, signing keys and Apple/Google access. The project is configured for them; nothing here has been run yet.

## 1. Accounts and project link

1. Create or use an Expo account, then run `npx eas-cli login` in `mobile/`.
2. Run `npx eas-cli init`. It writes `extra.eas.projectId` into the app config. The app uses that id for push tokens.
3. Replace the placeholders in `eas.json`:
   - `EXPO_PUBLIC_API_URL` for `development`, `preview` (staging) and `production`. Production must be HTTPS; the app refuses a non-HTTPS production URL at startup.
   - `submit.production.ios.ascAppId` (App Store Connect app id).
   - `submit.production.android.serviceAccountKeyPath` (Play Console service account JSON, kept out of git).

## 2. Push credentials

- **Android (FCM v1):** create a Firebase project, add the Android app with package `com.kukufreshzone.app`, create a service account key, and upload it with `npx eas-cli credentials` (Android, FCM V1).
- **iOS (APNs):** in the Apple Developer portal, create an APNs key (.p8) and upload it with `npx eas-cli credentials` (iOS, Push Notifications).
- Server: set `MOBILE_PUSH_ENABLED=true` and `EXPO_ACCESS_TOKEN` (from expo.dev, Access tokens) in the production `.env`.

## 3. Signing

- Let EAS manage keystores and provisioning profiles (the default). Do not commit keystores or `.p8` files.
- iOS needs an Apple Developer Program membership.

## 4. Build

```powershell
cd mobile
npx eas-cli build --profile development --platform android   # dev client, internal install
npx eas-cli build --profile preview --platform all            # staging, internal testing
npx eas-cli build --profile production --platform all         # store builds (auto-increments version)
```

- The Android store artifact is an AAB. Set `android.buildType` to `apk` in `eas.json` only if you want an APK for side-loading.
- iOS production builds need an Apple account for signing. EAS Build runs them in the cloud, so Windows is fine.

## 5. Submit

```powershell
npx eas-cli submit --profile production --platform android
npx eas-cli submit --profile production --platform ios
```

- Google Play: complete the store listing, data safety form (account, order, contact and device token data), and content rating. Start with the internal track.
- App Store Connect: privacy nutrition labels (contact info, identifiers for push tokens, purchase history), App Review notes with a test account for reviewers, and the support URL.

## 6. Assets still to replace

- `assets/icon.png` (1024x1024, no transparency for iOS), `assets/splash-icon.png`, and the Android adaptive icon layers. The current files are the Expo template placeholders.

## 7. Verification on a device

Nothing in this project has been run on a device yet. Before a store submission, check: sign-in and password reset from the email link, catalogue and cart, checkout, the M-Pesa prompt and payment status, staff queue actions, push tap-through to an order, and realtime updates while the app is open.
