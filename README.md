# KuyMase

Modern publishing platform (React + Vite + Express) packaged for web, Android,
iOS/iPadOS, Windows, macOS and Linux.

## Run locally

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

### Admin sign-in

Admin credentials are verified by the Express server and never shipped to the
client. Create a `.env` file (already git-ignored):

```bash
ADMIN_EMAIL="you@example.com"
ADMIN_PASSWORD_HASH="scrypt:<salt>:<hash>"
```

Generate the hash with:

```bash
npm run hash-admin-password -- "your-password"
```

Non-admin emails keep using the device-local reader session.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Express + Vite dev server |
| `npm run build` | Web bundle (`dist/`) and server bundle (`dist/server.cjs`) |
| `npm run build:web` | Web bundle only (used by the native/desktop builds) |
| `npm run start` | Run the production server |
| `npm run lint` | TypeScript type check |
| `npm run assets:generate` | Regenerate app icons and splash screens |
| `npm run desktop` | Run the Tauri desktop app against the local dev server |
| `npm run desktop:build` | Build the Tauri desktop bundles for the current OS |

## Native and desktop builds

The same web bundle is wrapped with:

- **Capacitor** for Android (`android/`) and iOS/iPadOS (`ios/`)
- **Tauri 2** for Windows, macOS and Linux (`src-tauri/`)

Everything is built by GitHub Actions in
[`.github/workflows/build-apps.yml`](.github/workflows/build-apps.yml) on every
push to `main`, on pull requests, and on `v*` tags.

### Downloading builds

1. Open the **Actions** tab of the repository.
2. Select the latest **Build apps** run.
3. Download the artifact for your platform:

| Platform | Artifact | Files |
| --- | --- | --- |
| Android phone/tablet | `kuymase-android` | `KuyMase-android-debug.apk` (signed, install directly), `KuyMase-android-release-unsigned.apk`, `.aab` |
| iPhone/iPad | `kuymase-ios` | `KuyMase-ios-unsigned.ipa` (or signed IPA) |
| Windows | `kuymase-windows` | NSIS installer + portable `.exe` |
| macOS | `kuymase-macos` | Universal `.dmg` (Intel + Apple Silicon) |
| Linux | `kuymase-linux` | `.AppImage` and `.deb` |

Pushing a tag such as `v1.0.0` also publishes all binaries to a GitHub Release.

### Installing unsigned builds

See [`INSTALL.md`](INSTALL.md) for the step-by-step Indonesian install guide.
Short version:

- **Android**: install the APK directly (enable "install unknown apps"). The
  debug APK is signed with the Android debug key; the unsigned release APK/AAB
  must be signed before distribution.
- **iOS/iPadOS**: the unsigned IPA must be re-signed with your Apple
  certificate (for example with Sideloadly, AltStore or Xcode) before it can
  be installed on a device.
- **Windows**: the Tauri installer and portable EXE are unsigned unless you add
  code signing, so SmartScreen will show a warning. Click **More info → Run
  anyway**.
- **macOS**: the app is unsigned unless you add code signing, so Gatekeeper
  will block it. Right-click → **Open**, or run
  `xattr -dr com.apple.quarantine /Applications/KuyMase.app`.

### Signing secrets (optional)

Add these in **Settings → Secrets and variables → Actions** to produce
installable, signed mobile artifacts.

| Secret | Purpose |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the release keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias |
| `ANDROID_KEY_PASSWORD` | Key password |
| `IOS_CERTIFICATE_BASE64` | Base64 of the `.p12` distribution certificate |
| `IOS_CERTIFICATE_PASSWORD` | `.p12` password |
| `IOS_PROVISIONING_PROFILE_BASE64` | Base64 of the `.mobileprovision` |
| `IOS_PROVISIONING_PROFILE_NAME` | Provisioning profile name |
| `IOS_TEAM_ID` | Apple Developer Team ID |

Optional repository **variables**:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Public URL of the deployed server, e.g. `https://kuymase.example.com`. Enables server-verified admin sign-in inside the Android/iOS/desktop builds. |
| `IOS_EXPORT_METHOD` | `ad-hoc` (default), `app-store-connect`, `development` or `enterprise` |

Without `VITE_API_BASE_URL` the native/desktop apps fall back to the local
reader session; admin sign-in requires the API.

### Building the desktop app locally

Requirements: Node.js 24+, Rust (stable) and the platform webview
(WebView2 on Windows, WebKitGTK on Linux, built-in WebKit on macOS).

```bash
npm install
npm run desktop        # dev, starts the Express server automatically
npm run desktop:build  # production bundles in src-tauri/target/release/bundle
```

### Building mobile apps locally

```bash
npm run build:web
npx cap sync           # or: npx cap sync android / npx cap sync ios
npx cap open android   # Android Studio
npx cap open ios       # Xcode (macOS only)
```

## Project structure

```
src/                 React application
server.ts            Express server (API + production static hosting)
src-tauri/           Tauri 2 desktop shell (Windows, macOS, Linux)
android/             Capacitor Android project
ios/                 Capacitor iOS project
assets/              Source icons and splash screens
resources/           Desktop icon source (PNG)
.github/workflows/   CI builds for every platform
```
