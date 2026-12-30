# Rust / Tauri 2 migration status

## Goal

Prove a Rust-backed Android application while preserving the existing Vite/HTML/CSS interface and keeping the stable Capacitor version untouched on `main`.

## Current branch

`migration/rust-tauri`

## What this scaffold adds

- Tauri 2 application configuration under `src-tauri/tauri.conf.json`.
- Rust application crate with the Android-compatible library crate types.
- A small pure Rust weekly-availability domain module.
- Typed availability states: available, maybe, unavailable. A missing member/day entry is returned as not updated.
- Validation for member limits, unknown members, duplicate member/day entries, invalid dates, non-Monday week start, and entries outside the selected week.
- Unit tests for the domain rules.
- Minimal frontend adapter in `src/native/tauri.js`.
- Separate Android and Rust CI workflows.
- Contributor conventions in `CONTRIBUTING.md`.

## What is deliberately not migrated yet

- `src/main.js` and `src/style.css` remain the existing frontend. This keeps the comfy UI and current local prototype behavior intact.
- The weekly availability UI is not yet wired to the Rust command.
- Supabase is not connected. Rust does not replace server-side membership authorization or RLS.
- Capacitor remains available as the legacy Android path on this branch. Do not delete it until Tauri Android is verified.
- No signed release build is configured yet.

## Windows developer prerequisites

Install:

1. Rust via rustup, using the stable MSVC toolchain.
2. Node.js LTS and npm.
3. Android Studio.
4. Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools, and NDK (Side by side).
5. Set `JAVA_HOME`, `ANDROID_HOME`, and `NDK_HOME`.

Add Android Rust targets from PowerShell:

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

## Install and run

From the repository root:

```powershell
npm install
npm run tauri:dev
```

For the Android project:

```powershell
npm run tauri:android:init -- --ci
npm run tauri:android:dev -- --open
```

To create a debug APK for an ARM64 Android phone:

```powershell
npm run tauri:android:build -- --ci
```

The Tauri CLI also supports AAB output; use `tauri android build --aab` when the release setup is ready. Refer to the official CLI reference for the current options.

## Dependency lockfiles

The first scaffold does not yet commit `package-lock.json` or `src-tauri/Cargo.lock`. Before treating the branch as reproducible, the first local setup contributor must generate and commit both:

```powershell
npm install
cd src-tauri
cargo generate-lockfile
cargo fmt
cargo test
cargo clippy --all-targets -- -D warnings
```

After the lockfiles are committed, update CI to use `npm ci` and Cargo's `--locked` flag. Review lockfile changes as part of dependency-update PRs.

## Required checks

```powershell
npm run build
cd src-tauri
cargo fmt --check
cargo test
cargo clippy --all-targets -- -D warnings
```

The GitHub workflows run these checks on the migration branch. The Android workflow produces a debug APK artifact; it does not sign or publish a public release.

## Migration sequence

1. Get Rust tests and Vite build green.
2. Get the Tauri Android debug APK built in CI.
3. Install and test on a physical ARM64 Android phone.
4. Test browser preview and the old Capacitor build separately.
5. Connect the weekly availability UI to the Rust command through `src/native/tauri.js`.
6. Add integration/parity tests before moving more business logic.
7. Connect account and circle data to Supabase with RLS tests.
8. Only after acceptance, create a reviewed PR to merge the new shell and later remove the legacy shell.

## Security reminders

- Tauri command arguments are untrusted input. Validate at the Rust boundary.
- Keep capabilities minimal; do not grant filesystem, shell, process, or unrestricted network permissions without a feature-specific review.
- Keep CSP restrictive and document any additional network hosts.
- Rust memory safety does not replace authentication, authorization, RLS, rate limits, data-retention design, or secure update signing.
- Do not claim end-to-end encryption.
