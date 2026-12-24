---
slice: 02
title: Handle error slugs in the app
status: implemented
spec: ../spec.md
---

# Slice 02: Handle error slugs in the app

## Goal

Replace the resolver chain with a single message lookup. Keep [ErrorAPI](../../../../src/shared/error/ErrorAPI.ts) responsible for parsing, showing, and logging errors, and leave recovery decisions to callers.

## Steps

- [x] In [shared/error](../../../../src/shared/error/), define `ErrorSlug` and one message dictionary covering the 12 [backend slugs](01-backend-error-slugs.md), native and local failures, `network`, `timeout`, and `unknown`. Remove the resolvers, operation arguments, URL fallbacks, and message matching.
- [x] Make `ErrorAPI.parse` return `{ slug, message, status? }` from Axios `response.data.slug`, native rejection `code`, or app `slug`. Preserve HTTP status when parsing again. Only show or log dictionary messages, never raw strings, payloads, or exception text.
- [x] In [iOS](../../../../ios/Questeria/RCTNativeAuth.mm) and [Android](../../../../android/app/src/main/java/com/questeria/auth/NativeAuthModule.kt), replace `SESSION_STORAGE` with `session_save_failed`, `session_restore_failed`, or `session_clear_failed` at the failing operation.
- [x] Give local [session](../../../../src/auth/session/), [sign-out](../../../../src/auth/services/rest/AuthRest.ts), and [store](../../../../src/auth/store/AuthStore.ts) failures slugs at their source. Preserve activation retries for save failures, network errors, timeouts, 429s, and 5xx responses.
- [x] In [AuthenticatedRequest](../../../../src/auth/session/AuthenticatedRequest.ts), renew only on `invalid_access_token` and expire only the matching session when renewal returns `session_expired`. Keep one shared renewal and at most one retry. In [QuestsSyncStore](../../../../src/quests/store/QuestsSyncStore.ts), refetch only on `sync_token_expired`.
- [x] Update [ErrorAPI tests](../../../../src/shared/error/ErrorAPI.test.ts) and [auth tests](../../../../src/auth/store/AuthStore.test.ts) for the new contract, including distinct 401s, missing or malformed slugs, safe output, and repeated parsing.
- [x] Run `yarn lint` and set `status: in-review`.
- [x] Wait for code review.
- [x] Run `yarn test` and compile both native targets. All 57 tests passed. The iOS Debug simulator build and Android `:app:compileDebugKotlin` succeeded.
- [x] Set `status: implemented` after review and verification.

## Decisions

- **Renewal and full sync require a slug:** A bare 401 or 410 does not identify a failed operation. Unknown slugs use the generic message without losing the status.
- **Scope assumption:** Migrate user-facing local failures. Internal database and quest validation exceptions without a public slug use `unknown`.
