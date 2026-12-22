---
slice: 01
title: Integrate credentials and sessions
status: implemented
depends_on: []
spec: ../spec.md
---

# Slice 01: Integrate credentials and sessions

## Goal

Build registration, sign-in, and session handling before connecting the signed-in app.

## Changes

### Backend [`main.py`](https://github.com/vahn-gh/Questeria_Backend/blob/main/main.py) and [`tests/test_auth.py`](https://github.com/vahn-gh/Questeria_Backend/blob/main/tests/test_auth.py) (edited)

- Add `account_id: UUID` to `GET /me`, using the authenticated user ID. Keep `username` and `display_name` nullable. Verify that renewing a session does not change the account ID and that a provider account also gets one.

### `src/auth/services/rest/{AuthRest,ProfileRest}.ts` (new); `src/shared/error/ErrorAPI.ts` (edited)

- `register` posts `{ username, password, display_name? }` to `/auth/register` (201); `signIn` posts `{ username, password }` to `/auth/sign-in` (200). Read `access_token` from each. `signOut` posts to `/auth/sign-out` with that bearer session token (204).
- `getAccountProfile` sends the bearer session token to `GET /me`. `AuthAdapter` maps registration, session token, and profile payloads at the API boundary.
- `ErrorAPI.parse` shows recognized server messages or an operation-specific fallback without logging the response body or request.

### `src/auth/native/specs/NativeAuth.ts` (new) and `package.json` (edited)

- Define the app-local TurboModule with `saveSession`, `loadSession`, and `clearSession`. Pass the session token, account ID, and configured API origin as one record. Add `codegenConfig` for the auth spec folder and native registration; do not add dependencies.

### `ios/Questeria/AuthSessionStorage.swift`, `ios/Questeria/RCTNativeAuth.mm`, `android/app/src/main/java/com/questeria/auth/{AuthSessionStorage,NativeAuthModule,NativeAuthPackage}.kt` (new)

App target registration changes `ios/Questeria.xcodeproj/project.pbxproj`, `ios/Podfile.lock`, and `android/app/src/main/java/com/questeria/MainApplication.kt`.

- On iOS, store the record as a device-only Keychain item with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`. Register `RCTNativeAuth` through Codegen and add the iOS sources to the app target.
- On Android, encrypt the record with AES-GCM using a non-exportable Android Keystore key and a fresh IV per write. Store only the encrypted record in an atomic file under `noBackupFilesDir`; register `NativeAuthPackage` in `MainApplication.kt`.
- Serialize native reads and writes. Return null only for an absent record, reject storage failures without including secret values, and make clearing an absent record safe.

### `src/auth/types/Auth.ts`, `src/auth/services/AuthSessionService.ts`, and `src/auth/store/AuthStore.ts` (new)

- Keep session validation, persistence, and server revocation in `AuthSessionService`; `AuthStore` owns active session state and retry state. Restore without a network call; never restore a record for another API origin or activate a session when secure storage fails.
- `register`, `signIn`, and `openSession` share session activation: fetch `/me` with the session token, validate the account ID, and persist the session before exposing it. If that lookup fails temporarily, let the user retry it without resending credentials or re-registering.
- `signOut` clears the current session after 204 or 401; a network or server error leaves the session active and allows retry. `expireSession` clears the session only if it matches the protected request that got 401. Abort that session's outstanding work on either exit.

### `src/auth/components/{FormContainer.tsx,CredentialsForm/}` and `src/auth/screens/{SignInScreen,RegisterScreen}.tsx` (new); `src/shared/navigation/types/{Screens,NavigationParams}.ts` (edited)

- Create accessible username, secure password, and optional display name fields with the shared theme. Disable duplicate submissions; show inline errors for invalid credentials, an unavailable username, invalid fields, rate limiting, and retryable failures.
- Trim the username and display name, omit a blank display name, and send the password unchanged. Use the registration bounds from the API in `src/auth/constants/limits.ts`: username 1–64 characters, password 8–1024, display name 2–32 when supplied. Let the API decide final validity and the client show a field error on 422.

## Decisions

- Add the account ID to `/me` instead of changing each sign-in response: one authenticated endpoint works for all three sign-in methods.
- Use one app-local TurboModule with React Native Codegen: iOS Keychain and Android Keystore protect the session token without an added library.
- Store encrypted session data outside Android backups: the Keystore protects the encryption key, not arbitrary session records.
- Share `CredentialsForm` between the two screens: they use the same fields, loading, and session retry behavior.
- Keep form state inside `CredentialsForm`: `FormContainer` only lays out its children.
- Pass bearer tokens explicitly on protected requests: a delayed response cannot pick up a newer session through global Axios defaults.
- Use `ErrorAPI` for server messages and fallbacks: FastAPI error data and Axios configs can contain submitted values or headers.
- Require server confirmation for sign-out: the user knows the API session was revoked, rather than only removed from this device.
- Keep API field mapping in `AuthAdapter` and move session I/O out of `AuthStore` so the store's state transitions are easy to follow.

### Plan

- [x] `main.py` and `test_auth.py`: add and test `account_id` in the sibling backend.
- [x] `NativeAuth.ts` and `package.json`: add the session methods and configure Codegen.
- [x] Native auth sources and app targets: implement and register secure session storage on iOS and Android.
- [x] `AuthRest.ts` and `ProfileRest.ts`: implement the exact API requests.
- [x] `Auth.ts` and `AuthStore.ts`: implement session persistence and lifecycle using `NativeAuth`.
- [x] `SignInScreen.tsx`, `RegisterScreen.tsx`, and navigation types: build the forms.
- [x] `FormContainer.tsx`, `CredentialsForm/`, and `limits.ts`: separate layout, form settings, and validation bounds.
- [x] Generate Codegen bindings for iOS and Android.
- [x] Verify iOS native compilation with a build-only check.
- [x] Verify Android native compilation with `:app:compileDebugKotlin` using SDK Platform 37.0, Build Tools 37.0.0, and NDK `28.2.13676358`.
- [x] Run the backend auth tests against disposable PostgreSQL; run `yarn lint` and `yarn test`.

## Out of scope

- Mounting the auth screens and starting quests safely (slice 02); provider sign-in (slice 03); the sign-out entry point on the profile page (slice 04).
