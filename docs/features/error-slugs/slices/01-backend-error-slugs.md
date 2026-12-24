---
slice: 01
title: Return error slugs from the backend
status: implemented
spec: ../spec.md
---

# Slice 01: Return error slugs from the backend

## Goal

Let the app distinguish auth, quest sync, and request validation failures without inspecting URLs or matching server messages. This slice changes only [Questeria_Backend](https://github.com/vahn-gh/Questeria_Backend).

## Steps

- [x] Define public error slugs in [shared/errors.py](https://github.com/vahn-gh/Questeria_Backend/blob/main/shared/errors.py). In [main.py](https://github.com/vahn-gh/Questeria_Backend/blob/main/main.py), return only `{"slug":"username_taken"}` or the corresponding slug. Preserve HTTP status and headers. Map FastAPI request validation failures to `validation_failed` (422) without returning submitted values.
- [x] Assign slugs at the failure sites in [auth/router.py](https://github.com/vahn-gh/Questeria_Backend/blob/main/auth/router.py) and [auth/utils/dependencies.py](https://github.com/vahn-gh/Questeria_Backend/blob/main/auth/utils/dependencies.py). Keep unknown usernames and wrong passwords indistinguishable.
- [x] In [quest_sync/router.py](https://github.com/vahn-gh/Questeria_Backend/blob/main/quest_sync/router.py), distinguish malformed tokens from expired ones. Never serialize exception text.
- [x] Extend the [auth](https://github.com/vahn-gh/Questeria_Backend/blob/main/tests/test_auth.py) and [sync](https://github.com/vahn-gh/Questeria_Backend/blob/main/quest_sync/tests/test_api.py) tests to assert exact response bodies, statuses, and existing `WWW-Authenticate` headers.
- [x] Run Ruff formatting and lint checks. Set `status: in-review`.
- [x] Wait for code review.
- [x] Run `uv run python -m unittest discover` with `TEST_DATABASE_URL` set to a migrated disposable PostgreSQL database. All 61 tests passed, including auth and quest sync integration tests. None skipped.
- [x] Set `status: implemented` after review and verification.

## Decisions

- **401s:** Use `invalid_credentials` for password sign-in, `invalid_access_token` for missing or rejected bearer tokens, and `session_expired` for rejected refresh tokens. A failed provider callback or handoff exchange uses `provider_sign_in_failed`.
- **Other auth failures:** Use `username_taken` (409), `invalid_registration_password` (explicit 422), `too_many_sign_in_attempts` (429), `invalid_sign_in_state` (400), and `provider_sign_in_unavailable` (503).
- **Sync:** Use `invalid_sync_token` (400) and `sync_token_expired` (410). Keep internal diagnostics separate from public slugs.
- **No compatibility layer:** Remove `detail` from these responses. Leave successful responses, redirects, and session behavior unchanged.
