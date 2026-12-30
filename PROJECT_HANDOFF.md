# The Lounge · Product Direction & Project Handoff

**Repository:** https://github.com/vernonohy91/The-Lounge  
**Document reviewed:** 29 December 2026  
**Current release stage:** v0.1.0 local prototype; Rust/Tauri proof-of-concept on `migration/rust-tauri`  
**Product direction:** a calm, private digital living room for small groups of people who already know one another.

> This is the product and engineering source of truth for contributors. Distinguish implemented, scaffolded, and planned work. Do not describe a prototype feature as secure or production-ready until its acceptance tests pass.

---

## Core product direction — do not lose this

**The Lounge exists to help close friends stay updated on one another's availability and spot real opportunities to meet up.** It is not primarily a general social network, a group-chat replacement, or a content feed.

The core user questions are:

1. **What's everyone up to?** Share brief updates so friends understand when someone is busy, free, or unsure.
2. **When could we meet?** See the circle's weekly availability in one glance and quickly identify days when several friends are free.
3. **Can we turn that opportunity into a plan?** Create a specific outing only when there is interest, then collect RSVPs.

### Product priorities

- **Weekly availability is a first-class core feature.** It must remain prominent inside Plans; do not replace it with event-only RSVP.
- **Availability and event attendance are different data.** Availability means "I may be free that day"; an RSVP means "I intend to join this particular outing."
- **Make the opportunity visible.** Show day-by-day counts and member indicators, highlight days with the strongest overlap, and make it easy to suggest an outing from a promising day. Keep the summary transparent; do not hide how it was calculated.
- **Make updates effortless.** A member should be able to update a week in under 30 seconds. Use simple day-level states first: Available, Maybe, Unavailable, and Not updated. Consider optional morning/afternoon/evening slots only if real users need them.
- **Start each week fresh.** Do not silently carry availability forward. A "copy last week" action may be offered, but the member must review and confirm it.
- **Respect uncertainty and privacy.** Not updated is not the same as unavailable. Members edit only their own availability. Do not expose detailed personal schedules or location unless deliberately shared.
- **The UI must work at a glance.** Prioritise clear weekly rows/columns, readable day labels, simple counts, familiar avatar indicators, and one obvious action. Avoid dense calendars, nested menus, dashboards, or unnecessary charts.
- **Keep the comfy visual identity.** Preserve the warm cream, sage, paper, and soft-wood aesthetic. Simplify the layout; do not replace it with a generic corporate calendar or loud social-media interface.

### Product test

A close friend should be able to open the app, understand who is free this week, identify the most promising day to meet, and update their own availability without instructions. If a proposed feature makes this basic task slower or harder, it should not be prioritised.

---

## Rust / Android migration status and required engineering mechanics

The Rust migration is intentionally isolated on **`migration/rust-tauri`**. The stable `main` branch remains the existing Vite + Capacitor prototype until the new path is built, installed, and regression-tested.

### Current migration scaffold

- Tauri 2 configuration and Rust crate are under `src-tauri/`.
- The existing HTML/CSS/Vite frontend remains in place to preserve the comfy UI.
- `src-tauri/src/availability.rs` contains pure Rust weekly-availability domain logic and unit tests.
- `src-tauri/src/lib.rs` contains thin Tauri IPC command wrappers.
- `src/native/tauri.js` is the only intended JavaScript-to-Rust bridge.
- Separate GitHub workflows are provided for Rust checks and an ARM64 Android debug APK.
- Capacitor remains on the migration branch as a temporary comparison path; do not remove it yet.

**Important status:** this is a migration foundation, not a completed Rust rewrite. The current frontend's availability screen has not yet been switched to the Rust command, Supabase is not connected, and the Tauri Android output must pass GitHub Actions and a physical-device test before it is treated as working.

### Mandatory structure for future contributors

Use the same predictable structure for new work:

- **Rust domain modules** (`src-tauri/src/*.rs`): pure business rules and typed models. Keep them independent of Tauri, UI, network, database, and filesystem.
- **Tauri commands** (`src-tauri/src/lib.rs` or a small commands module): thin IPC boundary only. Parse/validate untrusted input, call domain functions, return serializable DTOs.
- **Frontend bridge** (`src/native/*.js`): centralise native invoke calls here. Do not scatter Tauri `invoke()` calls throughout UI code.
- **Frontend UI** (`src/main.js`, `src/style.css`): presentation, accessibility, and user interaction. Do not duplicate authoritative business rules already owned by Rust.
- **Tests**: place domain unit tests next to the module; add integration/parity tests before replacing an existing frontend calculation.
- **Backend**: when cloud sync is introduced, Supabase Auth, PostgreSQL constraints, trusted functions, and RLS remain authoritative for account identity and circle membership. Rust on the phone is not a substitute for server authorization.

### Required implementation mechanics

1. Prefer small modules by domain (availability, plans, retention, backup) over one large Rust file.
2. Use typed enums for finite states; current availability wire states are `available`, `maybe`, and `unavailable`. Missing status means `not_updated`.
3. Availability is member-owned and scoped to a circle + local date. It is not an event RSVP.
4. Keep Tauri commands thin and domain functions deterministic. No business logic in commands or UI event handlers.
5. Validate every IPC payload at the Rust boundary, including IDs, lengths, allowed dates, duplicates, member limits, and collection sizes.
6. Use `Result` for recoverable errors. Do not panic on user input. Avoid `unwrap()`/ `expect()` in production paths.
7. Avoid `unsafe`; any exception requires written justification and explicit review.
8. Keep dependencies minimal and commit `Cargo.lock` for the application.
9. Run `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`, and `npm run build` before opening a PR.
10. Keep Tauri capabilities and CSP restrictive. Do not add shell, filesystem, process, unrestricted URL, or broad network permissions without a feature-specific security review.
11. Do not remove Capacitor, change the application ID, or rotate the Android signing key during this proof-of-concept.
12. Do not merge the migration into `main` until the Tauri Android build succeeds, the APK installs and opens on a physical ARM64 device, current UI behavior is regression-tested, and a reviewer approves the migration.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/RUST_MIGRATION.md](docs/RUST_MIGRATION.md) for the step-by-step developer rules.

---

## 1. Product vision

### What The Lounge is

The Lounge is a small, invite-only home for an existing circle of friends, family, or a close-knit group. It should make it easier to keep up with one another, make simple plans, and preserve a few good memories without the pressure and noise of mainstream social media.

**Product promise:** help close friends keep one another updated, see weekly availability at a glance, and turn shared free time into simple meetups. Private circles, familiar people, and a few meaningful memories support that core job.

### What The Lounge is not

- Not a public social network or friend-discovery app.
- Not a replacement for WhatsApp or Signal messaging.
- Not a Discord-style server with many channels and complex settings.
- Not a creator/course/membership platform.
- Not an engagement-optimised feed, popularity contest, or gamified habit app.
- Not a product that claims end-to-end encryption unless it is deliberately designed, implemented, audited, and tested.

### Target circle

- Typical circle: 4–15 people.
- Supported capacity: 2–30 members for the current product direction; revisit only with evidence.
- Members generally know one another outside the app.
- A person may own one circle and participate in other circles.
- No public member directory, open discovery, public profiles, or searchable circles.

### Product principles

1. **People before features.** Make it easier to care about a small group, not to spend more time in an app.
2. **Private by default.** Membership, posts, plans, media, and archives are visible only to authorized circle members.
3. **Low pressure.** No streaks, follower counts, public like totals, read-receipt pressure, or engagement ranking.
4. **Simple structure.** A member should understand the app without learning channels, servers, workspaces, or complicated roles.
5. **No surprise loss.** Explain what expires, what is archived, who can see it, and when it is permanently deleted.
6. **Comfort is a product feature.** Retain the existing warm, relaxed visual language.
7. **Useful offline, honest online.** Show clear sync/offline state; never pretend local demo data has been shared with other members.

---

## 2. Competitive review and what to learn

Research snapshot: 29 December 2026. Feature descriptions below are based primarily on official product/help pages and current app listings. Product availability can vary by country and platform.

| App | What it does well | What The Lounge should learn | What The Lounge should not copy |
|---|---|---|---|
| **BAND** ([Google Play](https://play.google.com/store/apps/details?id=com.nhn.android.band)) | Group posts, announcements, calendar, reminders, albums, polls, tasks, and group administration. | A reliable group home, practical event planning, persistent group information, and optional reminders. | Do not expose every tool at once. A small friend circle does not need a full club/school/team management suite. |
| **Retro** ([Google Play](https://play.google.com/store/apps/details?id=io.lonepalm.retro)) | Private-friend photo sharing and a weekly photo-journal/recap concept designed to feel less pressured than mainstream social media. | The emotional quality of small memories, a weekly rhythm, and an interface that does not demand constant posting. | Do not make The Lounge photo-only. Text updates, gentle support, and making plans are equally important. |
| **WhatsApp Communities** ([official overview](https://faq.whatsapp.com/495856382464992/)) | Familiar group messaging, announcement groups, smaller topic groups, events, polls, reactions, files, and admin controls. WhatsApp states that personal messages and calls in Communities are end-to-end encrypted. | Make invitations and everyday actions understandable. Keep event planning lightweight and easy to respond to. | Do not rebuild a full chat product or create multiple nested groups by default. A chronological circle feed and memory layer are the differentiators. |
| **Signal Groups** ([group chats](https://support.signal.org/hc/en-us/articles/360007319331-Group-chats), [group links](https://support.signal.org/hc/en-us/articles/360051086971-Group-Link-or-QR-code)) | Privacy-focused group messaging, group-link/QR invitations, optional admin approval, and clear group admin controls. Signal says its service has no record of group memberships, titles, avatars, or attributes. | Strong invitation controls, clear membership administration, privacy-minimising design, and honest security language. | Do not claim Signal-like end-to-end encryption. The current Supabase-style architecture is not E2EE. Do not add advanced messaging complexity without a real need. |
| **Discord** ([official server guide](https://support.discord.com/hc/en-us/articles/33023827550359-Discord-Server-Setup-Guide)) | Channels, role-based permissions, threads, polls, voice, and flexible invitation options. | Keep role permissions explicit and let people find the right conversation. | Avoid server/channel sprawl, dense navigation, voice-room features, and configuration-heavy onboarding. |
| **Circle** ([platform overview](https://circle.so/platform)) | A broad platform for paid memberships, courses, discussions, group chats, events, workflows, and community operations. | Consistent spaces, permission models, and useful event management. | Do not become a creator-business platform with courses, paywalls, analytics dashboards, AI automation, or monetisation-first design. |
| **Geneva / Bumble BFF** ([Geneva transition](https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building/), [Bumble availability update](https://support.bumble.com/hc/en-us/articles/30781191036317-Changes-to-Bumble-For-Friends-and-Bumble-BFF-Mode)) | Geneva combined group chat, forums, events, and community organisation. Its technology later powered Bumble BFF's group features. | The idea that friendship tools should support moving from online conversation to real-world meetups. | Do not treat the standalone Geneva app as a current independent product: it was wound down after the Bumble transition. Bumble's regional availability also varies. |

### Competitive conclusion

No single comparator is the exact product to copy. The best fit is a deliberately smaller combination:

- **BAND's practical group organisation**, reduced to only the tools a friend circle needs.
- **Retro's calm weekly-memory feeling**, extended beyond photos to small life updates and shared moments.
- **Signal's privacy mindset**, without claiming its encryption architecture.
- **WhatsApp's familiarity**, so inviting and onboarding friends feels effortless.

The Lounge's differentiator should be **quick friend updates + a glanceable weekly availability board + simple outing coordination**, supported by a warm interface and an optional memory ritual. The weekly availability board is a core product surface, not a secondary calendar feature.

---

## 3. Product shape for v0.2 and later

### Recommended navigation: three destinations

Keep the app to three primary destinations. Use a simple bottom navigation bar on Android and the same three destinations in a compact desktop navigation.

#### 1. Home

The shared living room.

- Circle name and a small member/avatar strip.
- One unobtrusive compose action: share a thought, small win, photo, or request for support.
- A chronological feed; newest first. No algorithmic ranking.
- Simple replies and a small set of expressive reactions.
- One pinned notice or circle reminder, not a separate complex noticeboard section.
- Clear empty state that invites a first post without pressuring members.
- Search can be added when there is enough content to make it useful.

#### 2. Plans

The weekly availability board is the primary view inside Plans. Specific outings are a follow-on action, not a replacement for the weekly board.

**Weekly availability — always visible first**
- Show the current week by day with member avatars/initials and clear counts.
- Let each member mark each day Available, Maybe, or Unavailable; show Not updated separately.
- Make it obvious which days have the strongest overlap so friends can spot meet-up opportunities immediately.
- Allow one-tap day-level updates and an optional "copy last week" action that requires review and confirmation.
- Start with day-level availability. Add optional morning/afternoon/evening slots only if real groups request them.
- Start a new week with fresh Not updated states; never silently copy previous availability.

**Outings — created when a suitable opportunity appears**
- Suggest a meal, coffee, outing, game, or other activity from a promising day.
- Add date/time options and an optional location/meeting note.
- Collect a separate RSVP: Going, Maybe, Can't make it.
- Show the event owner, status, and any reminder with per-circle quiet hours.
- Show upcoming outings after the availability overview; past outings can move to Memories.

Do not build a full calendar suite in the first iteration. The main job is to see the weekly overlap quickly; event details should stay lightweight.

#### 3. Memories

A calm place to revisit selected moments.

- Weekly Memory Capsule generated from that circle's activity.
- Members can nominate or save a post/photo to a capsule.
- Show the week/date and contributing members.
- Keep archive visibility and retention rules visible.
- Allow the circle to choose its retention policy.
- Never permanently delete content without a clearly stated policy and warning.

### Circle settings and profile

Keep settings out of the main navigation. Put them behind the circle menu or profile menu:

- Circle name, description, avatar/theme.
- Member list and roles.
- Invite management.
- Retention settings.
- Notification preferences.
- Block/report/help.
- Export and account controls.

### Features to keep, simplify, defer, or remove

| Existing / proposed feature | Decision | Guidance |
|---|---|---|
| Invite-only circles | **Keep — core** | Server-issued, revocable, expiring invites with optional approval. |
| 2–30 member capacity | **Keep — core for now** | Enforce on the server and re-evaluate only if real groups need a different range. |
| Feed with replies | **Keep — core** | Chronological, lightweight, no ranking or engagement metrics. |
| Reactions | **Keep, simplify** | Small expressive set; prevent duplicate reactions from the same member. Do not display popularity rankings. |
| Weekly outing availability | **Keep — core / first-class** | Show day-by-day Available / Maybe / Unavailable / Not updated states and member overlap at a glance. This is not interchangeable with event RSVP. |
| Specific outing planner | **Keep — supporting core** | Create a lightweight outing from a promising day; collect separate Going / Maybe / Can't make it RSVPs. |
| Noticeboard | **Fold into Home** | One or two pinned notices; do not create another top-level destination. |
| Weekly Memory Capsule | **Keep — signature feature** | Make it a gentle recap, not a surprise destructive wipe. |
| Manual backup/export | **Keep — safety feature** | Add cloud export later; validate imports and warn before overwriting. |
| Multiple circles | **Keep** | A person can own and join different circles. Make switching obvious but unobtrusive. |
| Member avatar customisation | **Keep, simplify** | Friendly preset avatars and a small set of colours are enough for the first release. |
| Voice input | **Defer** | Not core to the product; add only after accessibility and device-permission flows are tested. |
| Anonymous/quiet suggestions | **Later experiment** | Only if a real circle requests it; provide clear rules against abuse. |
| Circle presence/status | **Do not add permanent online status** | Keep availability as a weekly planning signal, not a real-time presence tracker. |
| Direct messages | **Do not build initially** | Members can use an existing messenger for private one-to-one conversation. |
| Public discovery/search | **Do not build** | Conflicts with the trusted-circle premise. |
| Public profiles/followers | **Do not build** | Not part of the product promise. |
| Streaks, badges, leaderboards, points | **Do not build** | Creates social pressure and contradicts the calm product. |
| AI-generated feed or engagement ranking | **Do not build** | Keep the feed transparent and chronological. |
| Courses, paid memberships, creator tools | **Do not build** | Not the target audience or use case. |
| Voice rooms/live streaming | **Defer / likely out of scope** | Adds substantial technical and moderation cost without solving the core job. |

---

## 4. Visual direction — retain the comfy UI

**Do not replace the current warm visual identity with a generic social-media template.** The current palette, card treatment, friendly avatar style, and bilingual tone are an asset.

### Preserve these design foundations

Current design tokens in the repository's CSS:

- Warm background: **#f6f1e7**
- Paper/card: **#fffdf8**
- Secondary paper: **#faf7f0**
- Sand: **#efe8d8**
- Main text: **#2e342d**
- Muted text: **#7c786c**
- Deep sage accent: **#315b44**
- Border: **#e6ddcb**
- Soft warm hero treatment around **#c9ae87**
- Rounded cards and panels, soft shadows, DM Sans + Noto Sans SC.

Retain the friendly, relaxed visual language, but improve hierarchy and mobile ergonomics.

### UX clean-up rules

1. **Reduce visible controls.** The top bar should show the circle identity/switcher and the user's profile. Put language, backup, invites, and administrative actions in menus.
2. **Use three primary destinations only:** Home, Plans, Memories.
3. **Make Plans glanceable.** Weekly availability must be the first and most prominent content in Plans, with days, member indicators, counts, and promising overlap visible without opening a detail screen.
4. **Keep weekly updates fast.** A member should update their availability in under 30 seconds using simple taps; don't require a full calendar form.
5. **Keep event RSVP visually separate.** Being free on Saturday is not the same as committing to Saturday dinner.
6. **Make one action visually primary on each screen.** For example, “Share an update” on Home and “Suggest an outing” from the weekly board.
7. **Avoid a dashboard full of panels.** Prioritise the feed on Home and the weekly availability overview on Plans; supporting content stays secondary.
8. **Keep spacing generous.** Use clear card groupings, readable line lengths, and comfortable touch targets.
9. **Keep the colour palette quiet.** No neon gradients, harsh black backgrounds, or excessive coloured badges.
10. **Use plain language.** Friendly English and natural Chinese; avoid enterprise terminology such as workspace, engagement, channel management, or member analytics.
11. **Respect reduced motion and text scaling.** Animation must be subtle and non-essential.
12. **Design mobile first.** Bottom navigation, safe-area padding, keyboard-safe composer, and touch-friendly dialogs.
13. **Keep desktop usable.** Use the same information architecture with a restrained max-width layout, not a separate complex dashboard.

### Visual acceptance checks

- A first-time member can identify Home, Plans, and Memories without explanation.
- A member can post or RSVP in a few taps.
- The interface remains readable at 320 px wide and with Android font scaling.
- Empty, loading, error, offline, and permission-denied states use the same calm design language.
- No main screen contains more than one primary call to action.
- Navigation and key controls have accessible labels, visible focus, and adequate contrast.

---

## 5. Current implementation status

### What exists in v0.1.0

The repository currently contains a Vite/JavaScript frontend with CSS and Capacitor configuration. The app is a local/offline prototype.

Implemented in the prototype:

- Multiple circles stored on the current device.
- Circle name, description, and configurable member capacity.
- Chinese / English interface.
- Demo member profiles, avatars, and identity switching.
- Posts, categories, search, replies, and toggleable reactions.
- Weekly outing availability planner (local prototype data only; keep as a first-class product feature).
- Persistent noticeboard and suggested get-togethers.
- Weekly local archive / Memory Capsule behavior.
- JSON backup export/import with version, size, and structural checks.
- PWA manifest and app-shell service worker.
- Capacitor Android configuration.

### Android build status

- GitHub Actions workflow: **.github/workflows/android.yml**.
- A debug APK build completed successfully on 29 December 2026.
- The Actions artifact name is **the-lounge-debug-apk**.
- The current workflow produces a debug APK for testing.
- A debug build is not a signed release distribution channel.
- A stable release signing key, release workflow, release notes, and update process still need to be finalised.

### Critical limitations — do not overstate the prototype

1. There are **no real user accounts** in the running frontend. Member switching is a demo.
2. There is **no multi-device synchronisation**. Each installation stores its own local data.
3. There is **no secure invite redemption** in the running frontend. Demo invite codes are not access control.
4. The frontend is **not connected to Supabase**. The SQL file is only a starter scaffold.
5. Weekly archival/reset is **local-device logic**, not a trusted server schedule.
6. There is no production push notification, reporting/moderation, account recovery, or account deletion flow.
7. The current data model and UI are not suitable for confidential or sensitive conversations.

Do not invite real members to rely on this prototype for private information until the P0 work and security tests below are complete.

---

## 6. Engineering roadmap

### P0 — Real accounts and identity

- Integrate Supabase Auth.
- Support account creation, email verification, sign-in, sign-out, password recovery, and session restoration.
- Decide whether social login is necessary; do not add providers before the basic account lifecycle is reliable.
- Derive the author ID exclusively from the verified session. Never trust a member ID selected by the client.
- Remove demo member switching and the “post as another member” selector in production mode.
- Add account deletion and a documented export/deletion process.
- Handle duplicate email, invalid credentials, network loss, expired sessions, and auth rate limits.

**Acceptance tests**
- Two real people can register and sign in on separate Android devices.
- A user cannot impersonate another member by editing local storage, client state, or API requests.
- Signing out prevents access to private cached content on that device.
- Verification and password recovery work end-to-end.
- Account deletion removes or anonymises data according to the published policy.

### P0 — Circles, membership, and invitations

- Users can own multiple circles and join circles they are invited to.
- Roles: owner, moderator, member. Define every permission in one role matrix.
- Enforce capacity in a database transaction, not only in the UI.
- Use high-entropy server-generated invitation tokens; store only hashes.
- Support expiry, revocation, one-time or limited-use redemption, and optional moderator approval.
- Redeem invitations atomically to prevent race conditions and over-capacity.
- Never expose invitation tokens in logs, analytics, error reports, or screenshots.
- Define owner transfer, moderator removal, member departure, circle closure, and data ownership.

**Acceptance tests**
- An outsider cannot read a circle by guessing its ID.
- Expired, revoked, exhausted, and malformed invitations are rejected.
- Concurrent redemption cannot exceed the circle capacity or token use limit.
- A member of Circle A cannot read or mutate Circle B unless separately authorised.

### P0 — Supabase, data access, and RLS

The **supabase/schema.sql** file is a scaffold only. It has not been proven secure merely because policies are present.

- Build a small data-access layer; UI components should not call Supabase directly everywhere.
- Connect Auth, profiles, circles, memberships, invitations, posts, replies, reactions, plans, notices, and memory capsules.
- Add explicit loading, empty, error, offline, retry, and reconnect states.
- Add database migrations and repeatable local/test environments.
- Test RLS using at least two accounts across at least two circles, including negative tests.
- Review every SECURITY DEFINER function, execution grant, search path, and ownership/role check.
- Ensure author IDs cannot be changed by ordinary update requests.
- Use server timestamps for authoritative event ordering and retention.
- Never ship a Supabase service-role key in the web app, PWA, APK, or public repository. Client apps may use only the public anon/publishable key; RLS and trusted server functions must enforce access.

**Existing schema items that still need explicit review**
- Validate and normalise auth metadata before inserting profile fields with length constraints.
- Use a restrictive search path and fully qualified references in security-definer functions.
- Review who can update/delete posts, notices, replies, plans, and memory capsules.
- Define owner transfer, owner departure, circle deletion, and orphan-data behaviour.
- Ensure invitation redemption, moderator powers, and capacity changes are transaction-safe.
- Add automated SQL/RLS regression tests.

### P0 — Safety, privacy, and abuse prevention

An invite-only app is not automatically safe. Safety controls are required before a real beta.

- Publish plain-language community rules and a privacy notice.
- Add report-post, report-member, and report-invitation flows.
- Add block and mute controls; define exactly how they affect shared-circle activity.
- Provide owner/moderator actions: remove content, remove members, revoke invites, and review reports.
- Rate-limit sign-up, login attempts, invite creation/redemption, posts, replies, and reactions.
- Add spam and invite-guessing protection.
- Treat all user text and uploaded files as untrusted. Escape content; never render raw user HTML.
- Define appeals and recovery from accidental moderation.
- Provide account data export and deletion.
- Publish retention rules: what is active, what is archived, who can see it, and when it is permanently removed.
- Keep notifications privacy-conscious; hide post content and sensitive circle details on lock screens by default.
- Do not market the app as end-to-end encrypted. Current architecture does not implement E2EE.

### P0 — Weekly availability board (core product requirement)

This is a defining feature of The Lounge. Do not defer it behind event RSVP or replace it with a normal calendar.

- Connect weekly availability to authenticated members and the active circle.
- Store one member-owned status per circle, member, and local date (or an equivalent week/day structure).
- Support Available, Maybe, Unavailable, and Not updated as distinct states.
- Reset the board for each new week using the circle's configured timezone; do not silently carry states forward.
- Show day-by-day member indicators and counts, with the highest-overlap days easy to spot.
- Make individual updates quick and mobile-friendly; aim for fewer than 30 seconds for a normal weekly update.
- Add optional copy-from-last-week only with explicit review and confirmation.
- Do not infer availability from online status, last seen, calendar access, or lack of response.
- Ensure members can edit only their own status; enforce this in RLS/server logic.
- Do not expose precise schedules, work calendars, locations, or reasons for being unavailable unless a member chooses to share them.
- Handle circle timezones and daylight-saving changes consistently.

**Acceptance tests**
- A member can update the week's availability in under 30 seconds on a small Android screen.
- Not updated is displayed separately from Unavailable.
- A member cannot change another member's availability through UI manipulation or direct API calls.
- The new week starts with fresh states; prior states remain available only if the product's retention policy permits history.
- A member can see which days have the strongest overlap without opening each member's profile.

### P1 — Specific outings and real-world coordination

- Let a member create an outing from a promising day on the weekly board.
- Create an event with title, date/time options, optional location, creator, and status.
- Keep event RSVP separate from weekly availability: Going / Maybe / Can't make it.
- Allow members to vote on possible dates when the date is not settled.
- Add per-circle reminder preferences and quiet hours.
- Handle time zones and daylight-saving changes correctly.
- Keep the event history lightweight; move completed outings into Memories.

### P1 — Weekly memories and retention

- Treat the weekly reset as a recap/transition, not silent permanent deletion.
- Move eligible posts into a weekly capsule in one idempotent server-side transaction.
- Use a circle-configured timezone and server-controlled schedule.
- Let members save/nominate a small number of highlights.
- Give each circle a transparent retention option, for example: archive for a chosen period, retain until an owner deletes, or do not archive.
- Explain archive visibility before posting and before changing retention settings.
- Do not let an owner silently change retention in a way that unexpectedly deletes member content.
- Keep backup schema versions and import validation; never silently overwrite newer cloud data.

### P1 — Android release and updates

- Keep application ID stable: **com.thelounge.circle**.
- Preserve the signing key used for public releases and store a secure backup outside GitHub.
- Never commit the keystore, signing passwords, Supabase secrets, or private tokens.
- Add a signed release APK/AAB workflow and versioned GitHub Releases.
- Increase Android versionCode on every release and maintain signing compatibility.
- Add release notes, SHA-256 checksum, and a simple install/update guide.
- Test fresh install, update-over-existing-install, app-data preservation, interrupted update, and rejected downgrade.
- Consider Google Play for ordinary users once the app is ready; Play provides managed update delivery when package name, version code, and signature are compatible.
- If distributing APKs directly from GitHub, explain that installation/update may require the user to download and install the new release unless a carefully designed updater is added.

### P2 — Only after the core is stable

- Private photo attachments with storage RLS, file-size/type checks, upload cancellation, deletion, and EXIF/location-metadata handling.
- Per-circle notification preferences.
- Better archive search and export.
- Additional themes and avatar choices.
- Accessibility and translation polish.
- Optional PWA/web install improvements.
- Optional anonymous suggestion feature only if real members request it and abuse controls are clear.

Do not add direct messages, public discovery, public profiles, gamification, AI feeds, audio rooms, streaming, courses, or creator monetisation as part of the near-term roadmap.

---

## 7. Data model direction

Use relational records with circle-scoped ownership and explicit access control.

| Entity | Purpose |
|---|---|
| **profiles** | Authenticated user profile, not a separate demo persona |
| **circles** | Name, description, owner, capacity, timezone, retention settings |
| **circle_members** | Membership and role per circle |
| **circle_invites** | Hashed token, expiry, use limits, revocation, approval status |
| **posts** | Circle update, authenticated author, created/expiry timestamps |
| **replies** | Reply linked to a post, circle, and authenticated author |
| **reactions** | Unique reaction keyed by post, user, and reaction type |
| **notices** | Small number of pinned circle reminders |
| **weekly_availability** | Member-owned availability status by circle and local week/day; distinct from event RSVP |
| **plans** | Specific outing details, date options, status, optional location |
| **plan_responses** | Going/Maybe/Can't make it or date-option votes for a specific outing |
| **memory_capsules** | Weekly snapshot and saved highlights |
| **reports** | Report category, target, reporter, review state, moderation outcome |
| **user_blocks** | User-level blocks/mutes with defined circle behaviour |
| **notifications** | Delivery preferences and non-sensitive notification metadata |

Every private record must be scoped to a circle and protected by RLS. Do not rely on a client-supplied circle ID as proof of membership.

---

## 8. Contributor workstreams

| Workstream | Responsibility | Deliverable |
|---|---|---|
| Product / UX | Three-tab navigation, warm visual system, flows, copy, accessibility | Screens, interaction specs, acceptance criteria |
| Frontend | Auth screens, Home/Plans/Memories, data adapter, loading/offline states | Connected responsive UI |
| Backend / Security | Auth, schema, RLS, invitations, retention, moderation | Tested Supabase implementation |
| Android | Capacitor lifecycle, permissions, secure storage, signing, releases | Installable signed Android builds |
| QA | Multi-user/device tests, RLS negative tests, backup/restore, accessibility | Repeatable test plan and beta checklist |
| Documentation | Setup, privacy, contributor guide, release notes | Maintained project docs |

### Collaboration rules

- Keep **main** stable; use feature branches.
- Open a pull request for each meaningful change.
- Link each PR to an issue with scope and acceptance criteria.
- Require review for Auth, RLS, invitations, media storage, retention, signing, and release workflow changes.
- Add CI checks for formatting/linting, build, unit tests, SQL/RLS tests, and Android debug build.
- Avoid parallel uncoordinated edits to schema, shared data models, and release workflows.
- Add CONTRIBUTING.md, a suitable open-source license, issue templates, and a private security-reporting route before inviting a wider contributor group.
- Do not copy proprietary UI, branding, or assets from competing apps. Learn from product patterns, then implement an original Lounge experience.

---

## 9. First beta milestone — definition of done

The Lounge should not be described as a real private multi-user app until all of the following pass:

- [ ] Real account creation, verification, login, logout, and recovery.
- [ ] A user can create a circle and become its owner.
- [ ] A user can create, revoke, and securely share an invitation.
- [ ] A second user can accept an invitation on another phone.
- [ ] Members see the same Home posts, replies, reactions, weekly availability, and Plans across devices.
- [ ] The weekly availability board shows Available, Maybe, Unavailable, and Not updated distinctly.
- [ ] Members can identify the most promising day to meet at a glance.
- [ ] Updating a week's availability takes less than 30 seconds in normal use.
- [ ] Weekly availability is separate from RSVP to a specific outing.
- [ ] Cross-circle read/write attempts are denied by RLS.
- [ ] Member capacity and invitation use limits are enforced atomically.
- [ ] Author identity comes from the authenticated session, not a client selector.
- [ ] Owners/moderators can report, remove, and revoke safely.
- [ ] Account export/deletion and retention rules are documented.
- [ ] Weekly capsule generation and expiry are server-controlled and tested.
- [ ] Offline, reconnect, loading, empty, and error states work.
- [ ] A signed Android release can update an earlier installation without losing app data.
- [ ] The existing warm visual identity is retained and the three-destination navigation is usable on small Android screens.

**Release rule:** Do not describe The Lounge as secure, private, synchronised, or end-to-end encrypted unless the corresponding implementation and tests actually support that claim.

---

## 10. Reference links

- [BAND on Google Play](https://play.google.com/store/apps/details?id=com.nhn.android.band)
- [Retro on Google Play](https://play.google.com/store/apps/details?id=io.lonepalm.retro)
- [WhatsApp Communities overview](https://faq.whatsapp.com/495856382464992/)
- [WhatsApp guidance on private and safe Communities](https://faq.whatsapp.com/458610306367976/)
- [Signal group chats](https://support.signal.org/hc/en-us/articles/360007319331-Group-chats)
- [Signal group links and QR codes](https://support.signal.org/hc/en-us/articles/360051086971-Group-Link-or-QR-code)
- [Discord Server Setup Guide](https://support.discord.com/hc/en-us/articles/33023827550359-Discord-Server-Setup-Guide)
- [Circle platform](https://circle.so/platform)
- [Geneva to Bumble BFF transition — TechCrunch, 18 September 2025](https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building/)
- [Bumble BFF regional availability — support update, 9 September 2026](https://support.bumble.com/hc/en-us/articles/30781191036317-Changes-to-Bumble-For-Friends-and-Bumble-BFF-Mode)
- [Google Play app update requirements](https://support.google.com/googleplay/android-developer/answer/9859350)
