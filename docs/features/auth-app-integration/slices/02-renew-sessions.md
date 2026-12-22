---
slice: 02
title: Renew sessions
status: in-review
spec: ../spec.md
---

# Slice 02: Renew sessions

## Goal

Renew expired access without interrupting the user. Keep offline access during outages and require sign-in when the backend rejects renewal.

## Steps

- [x] In `Questeria_Backend`, migrate `AuthSession` and update `issue_session` so registration, password sign-in, and provider exchange return `access_token` and `refresh_token`. Store only their hashes and expirations. Accept only access tokens as bearer credentials.
- [x] Add `POST /auth/refresh` with `{ refresh_token }`. Return a new `access_token` for the same session, or `401` for an invalid, expired, or revoked refresh token. `POST /auth/sign-out` revokes both tokens for that session only. Renewal must not revive a revoked session.
- [x] Update `AuthRest`, `AuthAdapter`, `AuthSessionFactory`, and the session types to carry both tokens through `/me` lookup and retry. Extend `NativeAuth` on iOS and Android to save both tokens, account ID, and API origin as one secure record. Restore without a network call.
- [x] In `AuthStore`, `Session`, and `AuthenticatedRequest`, share one renewal per active session when a protected request returns `401`. Save the new access token before retrying each request once. If a late `401` refers to an already replaced token, reuse the new token. Never retry under another session or let a late response overwrite it.
- [x] On refresh `401`, end only the matching session. On connectivity errors, `429`, or `5xx`, keep the session and allow a later retry. Surface secure storage failures without activating an unsaved token. Never refresh recursively.
- [x] Update slice 01’s sign-out handling: an access-token `401` is not proof of revocation. Renew and retry once. Only `204` confirms explicit sign-out; rejected renewal follows the expiration path instead.
- [x] Set `status: in-review` and wait for code review.
- [ ] Verify backend expiry, revocation, and isolation between sessions. Cover concurrent `401`s, transient failures, and stale responses in the existing auth tests. Regenerate Codegen bindings, compile both native targets, and run `yarn lint` and `yarn test`.
- [ ] Set `status: implemented` after verification.

## Decisions

- **Proposed lifetimes:** Replace the current 30-day bearer token with a 15-minute access token and a refresh token valid for 30 days from sign-in. Keep the refresh token stable within that window so a lost renewal response can be retried without losing the session.
- **Development reset:** The backend migration drops old sessions. We wipe device data, including secure storage, before testing. No legacy session handling is needed in the app. Still report secure storage failures.
- **Scope:** This slice exposes renewal and session expiration to callers. Realm cleanup, pending changes, and wiring quest requests to the session belong to slice 03. No navigation or provider UI changes.
