# The Lounge · Project Handoff & Feature Priorities

**Repository:** https://github.com/vernonohy91/The-Lounge  
**Status snapshot:** 29 December 2026  
**Current release stage:** v0.1.0 prototype  
**Product direction:** private, invite-only circles for small groups of people. No public profiles, no friend requests, and no recommendation algorithm.

> This document is the shared project handoff for contributors. Treat the status labels as authoritative: a feature described as planned or scaffolded is not yet production-ready.

## 1. Current state — what exists today

### Working prototype

The current frontend is a local/offline prototype built with Vite, JavaScript, CSS and Capacitor configuration.

Implemented in the local prototype:

- Multiple circles stored on the current device.
- Circle name, description and configurable member capacity.
- Chinese / English interface.
- Demo member profiles, avatars and identity switching.
- Posts, categories, search, replies and toggleable reactions.
- Outing availability planner.
- Persistent noticeboard and suggested get-togethers.
- Weekly local archive / Memory Capsule behavior.
- JSON backup export/import with version, size and structural checks.
- PWA manifest and app-shell service worker.
- Capacitor Android configuration.

### Verified Android build

- GitHub Actions workflow: `.github/workflows/android.yml`.
- A debug APK build completed successfully on 29 December 2026 (workflow run #3).
- The Actions artifact is named `the-lounge-debug-apk`.
- Debug artifact is for testing, not public release distribution. It expires according to the workflow artifact retention setting.
- The current workflow builds and uploads a **debug APK only**. It does not yet sign a release APK or publish a GitHub Release.

### Critical prototype limitations

These must be understood by every contributor:

1. **No real accounts yet.** Member switching is a local demo feature, not authentication.
2. **No multi-device sync.** Data is saved in browser/app local storage on one device.
3. **No secure invite redemption yet.** Any visible/demo invite code is not a real authorization control.
4. **No server-enforced circle membership in the running frontend.** The client is not yet connected to Supabase.
5. **Weekly reset is local.** It runs when the app opens and while it is open; it is not a trusted server scheduler.
6. **No push notifications, moderation/reporting, account recovery, or account deletion flow.**
7. Do not use the prototype for confidential or sensitive conversations.

## 2. Priority roadmap

### P0 — Identity, accounts and access control (must-have before real users)

- Integrate Supabase Auth into the app.
- Support email sign-up/sign-in, email verification, password reset and secure sign-out. Decide separately whether Google/Apple login is needed.
- Store a stable account ID from the verified auth session. Never let the client choose an arbitrary member ID as the posting identity.
- Add session restoration, expiry handling and account recovery.
- Add account deletion and a documented data-deletion process.
- Create/edit profile only for the authenticated account.
- Remove demo identity switching and client-side fake member creation from production mode.
- Handle duplicate accounts, invalid credentials, rate limits and expired sessions gracefully.

**Acceptance checks:**
- Two separate people can create accounts on two separate devices.
- A user cannot impersonate another user by editing local storage, request parameters or JavaScript state.
- Signing out removes access to private circle data on that device.
- Password reset / email verification work end-to-end.
- Account deletion removes or anonymizes the user's data according to the published retention policy.

### P0 — Circles, membership and invitations

- A user can own one or more circles and participate in other circles.
- Roles: owner, moderator and member, with clearly defined permissions.
- Enforce circle capacity on the server, not only in the UI.
- Generate high-entropy invitation tokens on the server; store only token hashes.
- Support invitation expiry, revocation, use limits and atomic redemption.
- Do not expose invite tokens in logs, analytics, screenshots or error messages.
- Add owner transfer, owner departure, moderator removal and circle deletion rules.
- Decide what happens to posts and archives when a member leaves or is removed.

**Acceptance checks:**
- An outsider cannot read a circle by guessing its ID.
- An expired, revoked, already-used (single-use) or over-capacity invite is rejected.
- Concurrent attempts cannot exceed the member capacity or over-consume an invite.
- A member of Circle A cannot read or mutate Circle B unless separately invited.

### P0 — Supabase integration and database security

The file `supabase/schema.sql` is a **starter scaffold only**. It is not wired to the frontend and must be reviewed and tested before production.

- Build a small data-access layer so UI code does not call Supabase from everywhere.
- Connect Auth, profiles, circles, posts, replies, reactions, availability, notices and memory capsules.
- Add realtime subscriptions with reconnect handling and duplicate-event protection.
- Add loading, empty, error and offline states.
- Validate every write on the server/database as well as in the UI.
- Test every Row Level Security (RLS) policy using at least two users in at least two separate circles.
- Review all SECURITY DEFINER functions, execution grants, search paths and owner/role checks.
- Add database migrations and a repeatable test project; do not rely on manually editing production SQL.
- Never put a Supabase `service_role` key in a browser or Android app. Client apps may use only the public anon/publishable key; RLS and trusted server-side functions must enforce access.

**Schema review items to resolve before launch:**
- Test profile creation with missing, oversized and malformed user metadata. The auth trigger inserts the metadata display name into a column capped at 24 characters; signup should normalize/validate it so an oversized value cannot make account creation fail.
- Review whether SECURITY DEFINER functions should use a more restrictive search path and fully qualified object names.
- Ensure users cannot change post/notice authorship through update operations; consider immutable author IDs or narrowly scoped update functions.
- Define and test owner transfer, owner departure, circle deletion and orphan-data behavior.
- Confirm invitation updates, member removal and circle-setting changes match the role matrix.
- Add automated RLS regression tests, including negative tests for cross-circle reads and writes.

### P0 — Safety, privacy and abuse prevention

Private-by-invitation does not automatically make an app safe. Build safety controls before inviting real groups.

- Publish clear community rules and an onboarding/privacy notice.
- Add report-post, report-member and report-invitation flows.
- Add block / mute controls and define how they affect circle interactions.
- Give owners/moderators tools to remove content, remove members, revoke invites and handle reports.
- Rate-limit sign-up, invite creation/redemption, posting, replies and reactions.
- Prevent spam, abusive invite guessing and automated account creation.
- Add server-side text-length limits and safe rendering. Treat user input as untrusted; escape text and never inject raw user HTML.
- Add a process for appeals and accidental moderation actions.
- Provide a clear way to export and delete a user's account data.
- Document retention: what disappears weekly, what enters an archive, who can see archives, and when data is permanently deleted.
- Keep private circles private by default. Do not add public indexing, public member lists or searchable invite codes.

### P1 — Photos, voice and notifications

- Add private media storage only after authentication and storage RLS policies are tested.
- Use private buckets and short-lived signed URLs; do not make member uploads publicly readable.
- Restrict file size and MIME types; verify file content server-side, not just its extension.
- Strip location metadata (EXIF) from images where appropriate and explain media visibility to members.
- Add upload cancellation, retry and deletion.
- Treat voice recording/transcription as opt-in. Request microphone permission only when needed and show a clear recording state.
- Add push notifications with explicit opt-in, per-circle controls and quiet hours.
- Avoid exposing message contents or sensitive circle details in lock-screen notification previews by default.

### P1 — Weekly wipe, archives and data portability

- Move weekly reset/expiry to a trusted server-side scheduler using a clearly defined circle timezone.
- Make archive creation and feed expiry transactional and idempotent.
- Give each circle a configurable retention mode: weekly, rolling period or manual.
- Make archive inclusion/retention understandable and controllable by the circle.
- Test backups across schema versions; validate the full document and relationships before importing.
- Make backup restore recoverable and avoid silently overwriting newer cloud data.
- Decide how media is included in exports and how deleted users appear in historical archives.

### P1 — Android release and updates

- Keep application ID stable: `com.thelounge.circle`.
- Create one permanent Android signing/upload keystore; back it up securely in at least two safe places.
- Never commit the keystore, passwords, signing files or service-role secrets.
- Configure GitHub Actions secrets for signing only after the release workflow is reviewed.
- Implement a signed release APK/AAB workflow and publish versioned GitHub Releases.
- Increase Android `versionCode` for every release and keep the signing certificate consistent.
- Add release notes, SHA-256 checksums and a clear installation/update guide.
- Explain that GitHub APK updates are normally manual unless an updater is deliberately implemented. Google Play is the simpler route for managed automatic updates.
- Test fresh install, upgrade-over-existing-install, downgrade rejection, app-data preservation and recovery from interrupted updates.
- Test on supported Android versions and a range of screen sizes.

### P2 — Product improvements

- Better circle onboarding and invite management.
- Member roles and permissions screen.
- Circle themes, avatars and configurable retention.
- Searchable circle archive and memory highlights.
- Outing planner improvements: timezone, reminders, date ranges and RSVP status.
- Accessibility: screen-reader labels, contrast, text scaling and touch target sizes.
- Localization review for natural Chinese and English wording.
- Performance improvements only after profiling realistic circle data sizes.
- Optional web deployment / PWA install path.

## 3. Safety and security rules for contributors

1. Never commit API secrets, signing keys, passwords, private invite tokens or personal user data.
2. Never put Supabase `service_role` credentials in frontend code, PWA assets, APKs or GitHub public files.
3. Do not trust client-side role checks, hidden buttons, local storage or UI-only member limits.
4. Enforce every private-data operation through authenticated server-side authorization and RLS.
5. Do not log message bodies, passwords, auth tokens, invite tokens or private media URLs.
6. Use HTTPS/TLS for network access. Protect locally stored session credentials using platform-appropriate secure storage; do not assume ordinary localStorage is secure.
7. Do not claim end-to-end encryption. The current design does not implement it.
8. Make retention, archive visibility, account deletion and moderation rules explicit to members.
9. Review dependency updates and security alerts; pin and update dependencies deliberately.
10. Require code review for authentication, RLS, invitation, storage, signing and data-retention changes.

## 4. Suggested contributor workstreams

| Workstream | Main responsibility | Deliverable |
|---|---|---|
| Product / UX | Flows, wording, permissions, accessibility | Wireframes and acceptance criteria |
| Android | Capacitor lifecycle, permissions, signing, releases | Tested Android release pipeline |
| Backend | Supabase Auth, schema, RLS, realtime, storage | Secure multi-user API/data layer |
| Frontend | Auth screens, data adapter, sync and error states | Connected app UI |
| Safety / QA | Threat model, abuse flows, RLS and device tests | Test plan and launch checklist |

## 5. Suggested GitHub collaboration process

- Keep `main` stable; work in feature branches such as `feature/auth-signup` or `fix/rls-post-author`.
- Open a Pull Request for every meaningful change.
- Require at least one reviewer for auth, RLS, invitations, storage and release workflow changes.
- Link each PR to an issue with scope and acceptance criteria.
- Add automated checks for lint/build, unit tests, SQL/RLS tests and Android debug build.
- Do not let multiple contributors independently edit the same schema or release workflow without coordination.
- Add `CONTRIBUTING.md`, a selected open-source license, issue templates and a security reporting policy before inviting a broad contributor group.

## 6. First milestone: real private circles

The first release that should be considered a real multi-user beta must satisfy all of these:

- [ ] Real account creation, verification, login, logout and recovery.
- [ ] A user can create a circle and become its owner.
- [ ] A user can generate and revoke a secure invitation.
- [ ] A second user can accept an invitation on another phone.
- [ ] Members see the same posts, replies and reactions across devices.
- [ ] Cross-circle read/write attempts are denied by RLS.
- [ ] Member capacity and invitation use limits are enforced atomically.
- [ ] Owners/moderators can report, remove and revoke safely.
- [ ] Account export/deletion and data-retention rules are documented.
- [ ] Weekly archival/expiry is server-controlled and tested.
- [ ] A signed Android release can update an earlier installation without losing app data.

**Release rule:** Do not describe The Lounge as a secure, private multi-user network until the account, invitation, RLS and cross-circle isolation tests pass.
