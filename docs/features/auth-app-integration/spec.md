# Auth app integration

Status: draft

## Goal

Let users sign in with a username and password, Google, or Apple, and keep each account’s quests private on a shared device.

## Behavior

- Register with a username, password, and optional display name. Registration signs the user in.
- Google and Apple open the device's default browser. A successful sign-in returns the user to Questeria through the provider return link and opens Quests. If the user cancels or declines in the browser, they can switch back to Questeria and cancel or try again without a session. The first successful provider sign-in creates a Questeria account. Later sign-ins with the same provider account return to it without asking for a Questeria username or linking accounts by email.
- Restore a saved session on relaunch and make its quests available offline. A new sign-in needs a connection. If the first fetch fails, show an error and **Retry** on Quests, not an empty list. Keep the session active.
- Open **Profile** from the quests screen to see the display name and username when available and to sign out. A profile still works as a sign-out entry point when its fields are absent.
- **Session expiration:** Silently renew an expired access token and continue sync. If renewal fails because the network or server is unavailable, keep offline access and retry later. If the API rejects renewal, lock Quests and ask the user to sign in again.
- **Account switching:** After renewal is rejected, another account can sign in without waiting for the previous user. Remove the previous account’s synced data and retain only its encrypted pending changes. Never show or upload those changes under another account.
- **Returning to an account:** Signing back in to the same account, including after password recovery, resumes pending sync on this device. Remove each saved change only after the server acknowledges it.
- **Explicit sign-out:** Pause edits and upload pending changes first. If upload fails, say “Some quest changes haven’t synced. Retry to save them before signing out. If you sign out now, you’ll lose those changes.” Offer **Retry sync**, **Stay signed in**, and **Sign out anyway**. Retry immediately and continue sign-out on success. Staying signed in resumes editing.
- Sign-out requires a connection. If revocation fails temporarily, keep the session and pending changes and allow retry. After confirmed revocation, wipe this account’s local data, keys, and credentials. Its next sign-in starts fresh.

## Design

- **Session renewal:** Extend the backend and slice 01’s session record to support access and refresh tokens for all three sign-in methods. Share one refresh across concurrent protected requests, retry each request at most once after renewal, and revoke only the current session’s token pair on sign-out. A rejected refresh ends the session; a transient failure does not.
- **Secure storage:** Extend the existing Codegen TurboModule, `NativeAuth`. Protect tokens and account-specific encryption keys with iOS Keychain or Android Keystore-backed storage. Never store tokens in MMKV or Realm. Send them only to the configured Questeria API. Keep HTTP and session state in TypeScript; use native APIs to generate the provider verifier and challenge and validate return links.
- **Quest lifecycle:** Realm is an encrypted offline sync cache, not an archive. Discard the legacy shared Realm without uploading it. Restore auth before opening Quests. Stop sync on session exit, clear in-memory state, and prevent late responses from affecting another session.
- **Pending changes:** On rejected renewal, securely retain only pending upserts with their full quest payloads and pending deletes with their IDs, scoped by API origin and account ID. Make that handoff durable before deleting the active Realm, its sync metadata and cache key. Keep recovery keys separate from session credentials. If there are no pending changes, retain nothing.
- **Resume sync:** Only a newly authenticated matching account can replay retained changes. Upload them before fetching a fresh snapshot without a sync token. A restored session with an existing cache continues from its saved sync token.
- [Backend authentication routes](https://github.com/vahn-gh/Questeria_Backend/blob/main/auth/router.py) handle sign-in. [`GET /me`](https://github.com/vahn-gh/Questeria_Backend/blob/main/main.py) returns `account_id` and nullable `username` and `display_name`. Use `account_id` to recognize the same account after session expiration.
- Open provider sign-in with React Native `Linking` and use iOS Universal Links and Android App Links for the provider return link. The API handles Google and Apple callbacks; the app receives only a session exchange code and exchanges it with the original client verifier. See the [backend provider flow](https://github.com/vahn-gh/Questeria_Backend/blob/main/auth/utils/provider_sign_in.py) and [React Native linking reference](https://gitlab.com/nash-io/frontend/mobile-app-react-native/-/tree/develop/src/shared/linking).
- Implement on iOS and Android. Local debug builds can use loopback HTTP for credentials and sync; live provider sign-in needs a public HTTPS dev API, registered provider callbacks, and an associated app link. Release endpoint and domain setup are not part of this feature.

## Agent testing

- Test on iOS only unless otherwise specified.
- Before each agent QA run, wipe all Questeria data on the test device, including Realm, MMKV, cached files, and credentials and keys in iOS Keychain or Android Keystore. Verify the app starts signed out with no local data.

## New dependencies

### Runtime dependencies

None. `NativeAuth` uses iOS and Android system APIs; React Native `Linking` opens the default browser.

### Dev dependencies

None. Reuse React Native Codegen, the existing Jest setup and renderer, and the installed `agent-device` CLI.

## Slices

1. [Integrate credentials and sessions](slices/01-credentials-and-sessions.md) — Implemented
2. [Renew sessions](slices/02-renew-sessions.md) — In review
3. Isolate the encrypted Realm and sync lifecycle by account. Preserve and replay pending changes after rejected renewal.
4. Connect authentication to Quests: startup, offline restore, account switching, and initial sync retry.
5. Add Google and Apple sign-in.
6. Add Profile, sync-before-sign-out choices, and local cleanup.

## Out of scope

Profile editing, building the password recovery flow, account linking or deletion, guest mode, and release setup.
