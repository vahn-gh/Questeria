---
slice: 01
title: Connect quests sync to FastAPI
status: implemented
depends_on: []
spec: ../spec.md
---

# Slice 01: Connect quests sync to FastAPI

## Goal

Use the real API without changing how the quests screen reads Realm or how the app retries sync.

## Changes

### `src/shared/services/AbstractRest.ts` (edited)

- Use `http://localhost:8000` on the iOS simulator and `http://10.0.2.2:8000` on the Android emulator in debug builds. Leave the endpoint unset in release builds.

### `android/app/build.gradle` (edited)

- Set the existing `usesCleartextTraffic` manifest placeholder to `true` for debug and `false` for release.

### `src/quests/services/rest/QuestRest.ts` (edited)

- `getQuestsSince` omits `sync_token` on the first fetch, maps the server's snake_case batch fields, and converts timestamps to `Date` and a null description to `undefined`.
- `postLocalUpdates` sends `{ updates }`. Upserts send `created_at` as UTC ISO 8601 and leave out `updated_at`; deletes send `type` and `id`.
- Reject a send before making the request if an update has an invalid quest UUID, label length, percentage, XP, or creation date. Keep the existing Axios `410` check, and reject both operations if the endpoint is unset.

### `src/shared/database/Database.ts` (edited)

- Bump the Realm schema version from 5 to 6. In the migration, delete quest rows without an outbox entry and reset the quests sync metadata. Keep the outbox and any quest row it references.

### `src/quests/services/mocks/MockQuestsServer.ts` and `MockQuestsServer.test.ts` (removed)

- Remove the mock and its tests now that the app no longer uses them.

### `src/quests/services/rest/QuestRest.test.ts` (new)

- Cover the first and incremental GETs, batch field and timestamp mapping, the upsert and delete request body, rejecting an invalid batch before POST, and distinguishing `410` from other failures.

### `README.md` (edited)

- Document how to start and migrate the sibling FastAPI backend, the two debug endpoints, and the `yarn ios` command for live QA.

## Decisions

- Keep API mapping in `QuestRest`: stores and Realm already use a separate app shape.
- Send no batch limit: FastAPI fixes batches at 100 and returns `has_more`.
- Validate UUIDs, labels (1–32 Unicode code points), integer percentage (0–100), integer XP (0–2,147,483,647), and valid creation dates before sending: the API can skip invalid updates and still return `204`, so a rejected send must leave the outbox intact.
- Reset the mock cache in a one-time migration: mock sync tokens can look valid to FastAPI but refer to a different history.
- Share the Axios client and sync code between platforms: only the development host differs because the Android emulator reaches the host through `10.0.2.2`.
- Keep local HTTP on Android debug builds only and reuse the iOS local-network allowance: no release transport changes are needed.

### Plan

- [x] `AbstractRest.ts`: set the iOS and Android debug URLs.
  - [x] `android/app/build.gradle`: allow HTTP in debug only.
- [x] `QuestRest.ts`: map GET batches and validate and send POST updates.
  - [x] `QuestRest.test.ts`: cover the API contract and `410` handling.
- [x] `Database.ts`: migrate to v6; clear the mock cache, keep the outbox.
- [x] `MockQuestsServer.ts` and its test: remove both.
- [x] `README.md`: document local setup.
- [x] Run `yarn lint` and `yarn test`.

## Out of scope

- Live simulator verification is in slice 02.
