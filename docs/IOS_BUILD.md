# iOS build

iOS builds are made in EAS, which runs them on macOS, so a Mac is not required.

```powershell
cd mobile
npx eas-cli@latest build --platform ios --profile preview
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```

- You need an Apple Developer account. EAS creates the signing certificate and provisioning profile with your Apple login.
- Bundle id: `com.kukufreshzone.app`. `ITSAppUsesNonExemptEncryption` is set to false (HTTPS only).
- The App Store listing needs `ascAppId` in `eas.json` (see `STORE_SETUP.md`).
