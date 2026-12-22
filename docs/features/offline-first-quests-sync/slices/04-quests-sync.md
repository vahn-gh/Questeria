---
slice: 04
title: QuestsSyncStore runs and triggers the sync
status: implemented
depends_on: [03]
spec: ../spec.md
---

# Slice 04: QuestsSyncStore runs and triggers the sync

## Goal

`QuestsSyncStore` sends local updates, then fetches and merges batches, one sync at a time, whenever a trigger from the spec fires.

## Changes

### `package.json` (edited)

- Add `@react-native-community/netinfo` at an exact version (`12.0.1`); `ios/Podfile.lock` updated by `pod install`.

### `src/quests/store/QuestsSyncStore.ts` (new)

- `@singleton()`, MobX observable: `isSyncing`. Uses `QuestSyncRepo`, `QuestRest` and `NetworkStore`.
- `sync(): Promise<void>`: if `isSyncing`, marks one more run and returns right away. Otherwise:
  1. Send: `loadLocalUpdates()`; if any, `postLocalUpdates(updates)`, then `removeSentLocalUpdates(queuedUpdates)`.
  2. Fetch: from `getSyncedMeta()?.syncToken`, call `getQuestsSince(syncToken)` and `mergeBatch(batch)` until `hasMore` is `false`.
  3. A `410` response: fetch all batches without a sync token into memory, then `replaceWithServerSnapshot({ quests, syncToken })` with the last batch's sync token. `ServerSnapshot` lives in `types/QuestSync.ts`.
  4. If another run was marked, run once more.
- `start()`: syncs now, on `AppState` becoming `active`, and on a MobX `reaction` to `NetworkStore.isOnline` turning `true`.
- A failed `sync()` rejects to its caller. The automatic triggers catch it with `ErrorAPI.log`.

### `src/shared/store/NetworkStore.ts` (new)

- `@singleton()`, MobX observable `isOnline` (default `true`). `start()` keeps it from NetInfo's `isConnected`.

### `src/shared/store/StoreLoader.ts` (edited)

- After `questsStore.load()`, calls `networkStore.start()`, then `questsSyncStore.start()`, without awaiting.

### `src/quests/services/rest/QuestRest.ts` (edited)

- `isSyncTokenExpired(error)`: `true` for a `410` response.

### `src/shared/error/ErrorAPI.ts` (edited)

- `log(error)`: parses the error like `show` and `console.warn`s it, without a toast.

### `jest.config.js` (edited)

- `transformIgnorePatterns` also transforms `mobx`.

### Glossary renames (edited)

- Sync terminology: `QuestSyncType` → `LocalUpdateType`, `QuestSyncRequest` → `LocalUpdate`, `PendingQuestSync` → `QueuedLocalUpdate` (`update` field), `QuestSyncSchema` → `QuestOutboxSchema` (Realm `QuestOutbox`, schema version 5), `GetQuestsSinceResponse` → `QuestsBatch`, `mergeServerChanges` → `mergeBatch`, `QUESTS_PULL_LIMIT` → `QUESTS_BATCH_LIMIT`.

### `src/quests/store/QuestsSyncStore.test.ts` (new)

- `QuestSyncRepo`, `QuestRest`, `ErrorAPI` and NetInfo are mocked with `jest.mock`.
- Sending runs before fetching, and `removeSentLocalUpdates` gets what was sent.
- Fetching continues while `hasMore`.
- Two `sync()` calls during a sync cause exactly one extra run.
- A `410` leads to `replaceWithServerSnapshot`.
- A failed send doesn't fetch and doesn't remove outbox rows.

## Decisions

- Automatic triggers only log errors: being offline is normal. Pull-to-refresh shows them (slice 05).
- Local writes trigger the sync from the store (slice 05), not here: the repo stays free of sync logic.
- No stored promise: `isSyncing` is the lock. A call during a sync resolves at once; its work is done by the queued extra run, and UI waits on `isSyncing`.
- `isSyncing` lives here, `isOnline` in the shared `NetworkStore`: connectivity isn't quest-specific.
- `410` is detected by `QuestRest.isSyncTokenExpired(error)` (axios error with `HttpStatusCode.Gone`): HTTP statuses are the REST layer's knowledge; the mock never returns it.
- Errors go through `ErrorAPI.log`, which uses `console.warn`: offline failures are normal and shouldn't open the red dev overlay.
- MobX class, so it's a `Store` in `src/quests/store/`.
- NetInfo's `isConnected === null` (unknown) counts as online: the sync then just tries and fails quietly.
- Paging and the extra run are recursive calls, not loops: `mergeBatchesFrom`, `fetchServerSnapshot`, `sendUpdatesAndFetchQuests`.
- `jest.config.js` transforms `mobx`: under the `react-native` export condition Jest gets mobx's ESM build.

## Out of scope

- The sync state indicator UI (no design yet).
