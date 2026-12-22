---
slice: 03
title: Quest repos for the list and for the sync
status: implemented
depends_on: [01, 02]
spec: ../spec.md
---

# Slice 03: Quest repos for the list and for the sync

## Goal

Two repos are the only code that touches the quest tables: `QuestsRepo` reads pages and writes user edits with their local updates, `QuestSyncRepo` loads and removes local updates, merges batches and replaces with a server snapshot.

## Changes

### `package.json` (edited)

- Add `uuid` and `react-native-get-random-values` at exact versions; `index.js` imports `react-native-get-random-values` first.

### `src/quests/services/` (restructured)

- Files grouped by role: `repos/`, `dao/`, `schemas/`, `adapters/`, `rest/`, `mocks/`.

### `src/quests/services/dao/QuestRows.ts` (new)

- `save(realm, quest)` and `remove(realm, id)` on the quests table. Called only inside a `realm.write` opened by a repo.

### `src/quests/services/dao/QuestOutbox.ts` (new)

- `queue(realm, questId, type)`: adds or replaces the quest's local update with `queuedAt = now`.
- `getQueuedIds(realm)`: ids of quests with a local update. Called only inside a repo's `realm.write`.

### `src/quests/services/repos/QuestsRepo.ts` (edited)

- `@singleton()`. Exports `QuestsChange` (the `watchQuests` payload).
- Every method gets Realm through `getAvailableInstance()`, so it throws `Error('Database unavailable')` when Realm can't be opened.
- `loadPage(after: Quest | null): Promise<Quest[]>`: up to `QUESTS_PAGE_SIZE` quests after `after`, newest first (`createdAt` desc, then `id` desc).
- `watchQuests(listener): Promise<() => void>`: Realm change listener on the sorted quests; passes `{ deletions, insertions, modifications, readQuestAt(index) }`. Resolves to the unsubscribe.
- Each write is one transaction with its local update in the outbox:
  - `createQuest(draft: QuestDraft): Promise<Quest>`: `id = uuid v4`, `createdAt = now`, `Upsert`.
  - `updateQuest(quest: Quest): Promise<void>`: `Upsert`.
  - `deleteQuest(id: string): Promise<void>`: removes the quest, `Delete`.

### `src/quests/services/repos/QuestSyncRepo.ts` (new)

- `@singleton()`. Exports `QueuedLocalUpdate`: `{ update: LocalUpdate, queuedAt }`.
- `getSyncedMeta(): Promise<SyncMeta | null>`: `null` when nothing was ever fetched.
- `loadLocalUpdates(): Promise<QueuedLocalUpdate[]>`: every outbox row; the upsert's quest is read from Realm now. An upsert whose quest is missing is skipped.
- `removeSentLocalUpdates(sent: QueuedLocalUpdate[])`: deletes each outbox row whose `queuedAt` still matches.
- `mergeBatch(batch: QuestsBatch)`: one transaction. Saves `quests` and removes `deletedIds`, skipping quests with a local update. Saves `syncToken = nextSyncToken`; sets `syncedAt = now` when `hasMore` is `false`.
- `replaceWithServerSnapshot({ quests, syncToken }: ServerSnapshot)`: one transaction. Deletes every quest without a local update, saves the snapshot's quests without a local update, saves the sync token and `syncedAt`.

## Decisions

- Two repos, split by caller: screens use `QuestsRepo`, the sync uses `QuestSyncRepo`. `QuestsRepo` still writes to the outbox, because a user edit and its local update must be one transaction.
- Only repos open `realm.write`; the DAOs run inside it, so every write stays atomic.
- Pages are read with a key (`after` quest), not an offset: a quest inserted while scrolling doesn't shift the next page.
- The repos return plain `Quest` objects through `QuestRowAdapter`; Realm objects never leave them.
- `loadLocalUpdates` reads the upsert payload at send time: repeated edits send only the latest version.
- Deleting a quest that was never sent still queues a `Delete`: the server ignores unknown ids, and the repo doesn't need to know what the server has.
- `uuid` + `react-native-get-random-values`: Hermes has no `crypto.randomUUID`.
- No Jest tests: Realm is native and doesn't run under Jest.
- `watchQuests` is async: Realm opens asynchronously, so the listener can only be attached after `getAvailableInstance()`.
- `modifications` are Realm's `newModifications`: indexes into the list after the change, which is what the store updates.

## Out of scope

- When local updates are sent and batches fetched (slice 04).
