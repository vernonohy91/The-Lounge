# The Lounge · 小圈子

A mobile-first prototype for small, invite-only communities. This version is an **offline/local prototype**: it runs in a browser or inside a Capacitor Android shell, and saves data on the current device. It does not yet synchronize data between people or enforce real invitation security.

## Experimental Rust / Tauri Android migration

The Rust migration is being developed on the separate `migration/rust-tauri` branch. The `main` branch remains the stable Vite + Capacitor prototype while this path is verified.

- Tauri 2 and the Rust crate live in `src-tauri/`.
- Existing HTML/CSS/Vite UI is retained to preserve the current warm, comfortable design.
- The first pure Rust domain module is weekly availability under `src-tauri/src/availability.rs`.
- Native calls are centralised in `src/native/tauri.js`.
- See [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/RUST_MIGRATION.md](docs/RUST_MIGRATION.md) before making changes.
- This is a foundation, not yet a completed migration: the UI is not connected to the Rust availability command, Supabase is not connected, and the Tauri Android build/device test still must pass.

Do not remove Capacitor or merge the migration into `main` until the Tauri Android APK is built in CI, installed and tested on a physical ARM64 phone, and reviewed for regressions.
  
## What works in this prototype

- Multiple local circles, each with its own name, description, member limit, posts, noticeboard, outing availability, and memory capsules.
- A bilingual Chinese/English interface.
- Member avatar/profile editing and demo identity switching.
- Feed publishing, category filters, search, replies, and toggleable reactions (one reaction of each type per demo member per post).
- A weekly outing planner. The current demo identity can edit their own availability; other members' values are sample data.
- Persistent noticeboard entries and suggested get-togethers.
- Weekly feed reset that moves posts into a local Memory Capsule. The reset is checked when the app opens and while it remains open. It is **not a server scheduler**.
- JSON backup export/import with version checks, size limits, basic structural validation, and referential checks.
- Installable PWA shell and offline app-shell caching.
- Capacitor configuration and a GitHub Actions workflow for Android APK builds.

## Quick preview

Open `prototype-preview.html` for a no-install visual/interaction preview. For reliable local saving, PWA installation, and the full development workflow, run the app through Vite instead. Rebuild the standalone preview after source edits with `npm run preview:standalone`.

## Run locally

Requirements: Node.js 24+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production web build:

```bash
npm run build
npm run preview
```

To test PWA installation, serve the app on `localhost` or deploy it over HTTPS. Service workers do not register on plain HTTP sites except localhost.

## Build the Android app

Install Android Studio 2026.1.4+ and the Android SDK first. Capacitor 9 supports Android 8+ (API 26+). Then:

```bash
npm install
npm run build
npx cap add android       # first time only
npx cap sync android
npx cap open android
```

Build a test APK from Android Studio, or from a terminal:

```bash
cd android
./gradlew assembleDebug
```

The debug APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. Debug builds are for testing and should not be used as the public update channel. The GitHub Actions workflow publishes a signed release APK only when the signing secrets are configured.

### GitHub Android builds

1. Create a GitHub repository and push this project.
2. GitHub Actions runs the Android build when manually dispatched or when you push a tag such as `v0.1.0`.
3. The workflow always uploads a debug APK as an Actions artifact for testing.
4. To publish a signed APK in a GitHub Release, create a permanent Android upload keystore and add these GitHub Actions secrets:
   - `ANDROID_KEYSTORE_BASE64` — base64-encoded `.jks` or `.keystore` file.
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_PASSWORD`
5. Keep the keystore and passwords backed up securely. **Every future release must use the same signing key and a higher Android `versionCode`** or Android will refuse to install it as an update over the existing app. The GitHub workflow assigns an increasing `versionCode` from the Actions run number.

Example tag:

```bash
git tag v0.1.0
git push origin v0.1.0
```

The workflow generates the native Android project during CI, so the `android/` folder is intentionally not committed in this starter. To keep a locally customized native project, remove `android/` from `.gitignore` after generating it and commit it deliberately.

## Supabase backend foundation

`supabase/schema.sql` is a starting point for the real multi-user backend. It defines profiles, circles, memberships, hashed invitations, posts, replies, reactions, availability, notices, and memory capsules. It also includes RLS policies and server-side RPC functions for circle creation and invitation redemption.

This frontend prototype is **not wired to Supabase yet**. Before enabling real users:

1. Create a Supabase project and review `supabase/schema.sql` with a database/security reviewer.
2. Apply the schema to a test project first, then test every RLS policy using at least two separate accounts in separate circles.
3. Add the Supabase JS client and an authenticated data adapter; remove demo identity switching and client-side member creation.
4. Move weekly archival/expiry into a trusted scheduled database task or Edge Function.
5. Add authenticated storage policies before supporting member-uploaded photos or voice notes.
6. Add server-side rate limits, abuse reporting, account deletion, and privacy/retention controls before public distribution.

Do not put a Supabase `service_role` key in the app. Android/PWA clients may contain only the project URL and public anon key; authorization must come from RLS and trusted server-side functions.

## Important prototype limitations

- Local data is stored in browser localStorage. Clearing browser/app data can remove it; export backups regularly.
- Demo invite codes do not grant access to another device. They are not secure invitations.
- Demo member switching is not authentication. Do not use this build for sensitive or confidential conversations.
- The weekly reset runs on app launch and while the app is open, not reliably while the phone is offline or the app is closed.
- There is no cloud sync, push notification service, moderation system, or real account recovery yet.

## Project layout

```text
src/main.js                 App UI and local prototype logic
src/style.css               Responsive warm Lounge theme
public/manifest.webmanifest PWA install metadata
public/sw.js                App-shell service worker
public/icons/lounge.svg     App icon
capacitor.config.ts         Android wrapper configuration
scripts/set-android-version.mjs  Monotonic Android release versioning
supabase/schema.sql         Multi-user backend schema and RLS starting point
.github/workflows/android.yml  Android CI and optional signed release
```

## License

Choose a license before making the repository public. The project is currently provided as a prototype starter without an assigned open-source license.
