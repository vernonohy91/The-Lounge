# Contributing to The Lounge

The Lounge is a calm, private tool for close friends to share brief updates, see weekly availability at a glance, and find opportunities to meet. Keep every contribution aligned with that purpose.

## Supported architecture during migration

- **Frontend:** existing HTML/CSS/JavaScript + Vite. Preserve the warm cream/sage/paper visual identity.
- **Native shell:** Tauri 2.
- **Application/domain logic:** Rust under `src-tauri/src`.
- **Frontend/native bridge:** small typed/validated wrappers under `src/native`.
- **Accounts and shared data (future connection):** Supabase Auth + PostgreSQL RLS. Never put service-role credentials in the app.
- **Android:** Tauri Android target. Capacitor remains only as the legacy comparison/build path until Tauri Android is verified.

Do not start a second application architecture, introduce another state-management framework, or rewrite the UI without a reviewed design/technical proposal.

## Rust mechanics and structure

1. Keep business rules in small domain modules under `src-tauri/src` (for example, `availability.rs`). Keep Tauri commands in `lib.rs` thin: validate the transport boundary, call a pure domain function, and return a serializable DTO.
2. Domain functions must not depend on Tauri, the WebView, network access, a database, or filesystem state. This keeps them deterministic and easy to test.
3. Use typed Rust enums for finite states. Use Serde DTOs with explicit naming conventions; frontend payloads use camelCase and enum wire values use documented snake_case strings.
4. Validate all untrusted IPC input: length, range, membership, date windows, duplicate records, and resource limits. Never trust an ID because it came from the UI.
5. Return useful `Result<T, String>` errors at the command boundary. Do not panic on user input. Avoid `unwrap()`/ `expect()` outside tests and cases where a failure is truly an invariant.
6. Avoid `unsafe`. Any proposed unsafe block needs a written reason, a narrow scope, tests, and explicit reviewer approval.
7. Add unit tests for each domain rule and edge case before exposing a new command to the UI.
8. Run formatting, linting, and tests before opening a PR:
   - `cd src-tauri && cargo fmt --check`
   - `cd src-tauri && cargo clippy --all-targets -- -D warnings`
   - `cd src-tauri && cargo test`
   - `npm run build`
9. Keep dependencies minimal. Add a dependency only when the standard library or an existing crate is insufficient; explain security/maintenance impact in the PR.
10. Commit both `package-lock.json` and `src-tauri/Cargo.lock`. This initial migration scaffold does not yet include either lockfile; the first developer setting up the branch should run `npm install` and `cd src-tauri && cargo generate-lockfile`, review and commit both lockfiles, then change CI to use `npm ci` and `cargo test --locked` / `cargo clippy --locked`. Review dependency updates deliberately; do not use floating Git dependencies.

## Frontend/native boundary

- The frontend owns presentation and accessible interactions; Rust owns authoritative domain rules.
- Do not duplicate critical business rules in JavaScript and Rust. During migration, keep the current UI working while each feature is switched to the Rust command and covered by parity tests.
- All native calls go through a small adapter in `src/native`; do not scatter `invoke()` calls throughout the UI.
- Browser/PWA preview must have a clear fallback or disabled state for native-only functionality.
- Expose only the Tauri commands the UI needs. Do not add broad filesystem, shell, process, or URL permissions by default.
- Keep the Content Security Policy restrictive. Any change that adds remote hosts, inline script allowances, plugins, or capabilities requires security review.

## Weekly availability is core product logic

- Model each member's status by circle + local date (or equivalent week/day key).
- Supported statuses: `available`, `maybe`, and `unavailable`.
- No record means `not updated`; it must never be interpreted as unavailable.
- Weekly availability is not an event RSVP. A person may be available on a day and still decline a specific outing.
- The board must show day-by-day counts and member indicators so friends can see the best overlap in one glance.
- Each user can change only their own availability. Enforce this in server authorization/RLS when cloud sync is added.
- New weeks start fresh. Do not silently carry availability forward. A copy-last-week action must be explicit and reviewed by the member.
- Keep day-level input as the default; do not add detailed time slots unless members ask for them.
- Keep the weekly update flow fast (target under 30 seconds on a phone).

## Security and privacy

- Never commit credentials, private invitation tokens, user data, signing keys, or environment files.
- Never embed a Supabase service-role key in frontend assets or an APK.
- Client-side visibility checks are not authorization. Use database RLS / trusted server-side validation for every private read and write.
- Treat all user text, file names, images, and imported backups as untrusted.
- Do not log post contents, auth tokens, invitation tokens, or private media URLs.
- Do not claim end-to-end encryption unless a reviewed E2EE implementation exists and is independently tested.
- Add tests for unauthorized access and cross-circle data isolation with every backend/security change.

## Visual and product consistency

- Keep the cozy cream, sage, warm-wood, soft-shadow, rounded-card UI.
- Primary navigation stays limited to Home, Plans, Memories.
- Weekly availability is the first and most prominent view within Plans.
- Prefer a clear glanceable overview and one primary action over dashboards, nested menus, or dense calendars.
- No public discovery, popularity ranking, streaks, engagement bait, or unnecessary social features.
- Support natural Chinese and English, keyboard/screen-reader use, reduced motion, and text scaling.

## Git workflow

- Keep `main` stable. Do migration work in `migration/rust-tauri` until the Tauri Android build is proven and reviewed.
- Use feature branches from the agreed migration branch, with a narrow scope.
- Open pull requests; do not force-push shared branches.
- Require review for Rust IPC commands, Tauri capabilities/CSP, account/auth work, RLS, invitations, retention, and Android signing.
- Include purpose, implementation details, tests run, screenshots for UI changes, and known limitations in every PR.
- Do not merge or remove the Capacitor path until the Tauri Android test build runs on a real Android device and passes a regression checklist.

## Definition of a good contribution

A good change is small, tested, documented, safe by default, and makes it easier for a close circle to share availability or meet up without adding pressure or complexity.
