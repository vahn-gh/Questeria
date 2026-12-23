# Error slugs

Status: draft

## Goal

Classify failures where they originate. Keep [ErrorAPI](../../../src/shared/error/ErrorAPI.ts) as the app’s only entry point for parsing, showing, and logging errors, without teaching it how auth, sessions, or sync work.

## Behavior

- Users see a message from the app’s dictionary. Missing or unrecognized slugs get a safe generic message. Never show or log raw response bodies, validation inputs, request data, or native error text.
- Invalid credentials, rejected access tokens, and rejected refresh tokens are distinct failures, even though all three return HTTP 401. Only rejected renewal ends the session. Temporary failures remain retryable.
- Saving, restoring, and clearing a session have distinct messages. An expired sync token still triggers a full sync.

## Design

- All error slugs use lowercase `snake_case` across the backend, native modules, and app.
- The [backend](https://github.com/vahn-gh/Questeria_Backend/blob/main/shared/errors.py) returns a stable slug, e.g. `{"slug":"username_taken"}`, and preserves HTTP status and headers. Include FastAPI validation failures without echoing submitted values.
- [iOS](../../../ios/Questeria/RCTNativeAuth.mm) and [Android](../../../android/app/src/main/java/com/questeria/auth/NativeAuthModule.kt) supply the specific slug through React Native’s rejection `code` field. App-generated errors carry `slug` directly.
- Keep `ErrorSlug`, the message dictionary, and `ErrorAPI` in [shared/error](../../../src/shared/error/). Parse once into `{ slug, message, status? }`. Recognize generic transport failures such as timeouts and offline requests. Replace the resolver hierarchy, URL fallbacks, operation arguments, and message matching with direct slug lookup.
- [Auth](../../../src/auth/session/AuthenticatedRequest.ts) and [sync](../../../src/quests/store/QuestsSyncStore.ts) decide when to renew, retry, clear a session, or refetch. `ErrorAPI` never makes those decisions.

## Compatibility

The app is unreleased. Replace `detail` with `slug` directly. No backward compatibility or migration of development data is required.

## New dependencies

### Runtime dependencies

None.

### Dev dependencies

None.

## Slices

1. [Return error slugs from the backend](slices/01-backend-error-slugs.md) — Draft
2. Replace the app’s resolvers with slug lookup and migrate local errors, native storage failures, and their callers together.

## Out of scope

Changing session or sync policy, redesigning error UI, and adding translations.
