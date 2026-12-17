# Android build

Builds run in EAS (cloud), so no local Android Studio is needed.

```powershell
cd mobile
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
```

- `preview` uses the staging API and internal distribution (an APK you can install on a device).
- `production` makes an AAB for Google Play and auto-increments the version code.
- Package id: `com.kukufreshzone.app`. Signing keys are created and stored by EAS on the first build.

Local builds (`npx expo run:android`) need a development build and a configured Android SDK with JDK 17. That path is not part of the release process.
