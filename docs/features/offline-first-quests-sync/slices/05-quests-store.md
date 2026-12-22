---
slice: 05
title: QuestsStore reads the loaded quests from Realm
status: implemented
depends_on: [04]
spec: ../spec.md
---

# Slice 05: QuestsStore reads the loaded quests from Realm

## Goal

`QuestsStore` shows quests page by page from Realm and reads them again whenever a quest changes in Realm, so local writes and synced batches both show up. It also offers create, edit, delete and refresh.

## Changes

### `src/quests/services/repos/QuestsRepo.ts` (edited)

- `loadQuests(count): Promise<Quest[]>`: the first `count` quests in the list's sort order (`createdAt` desc, then `id` desc). Replaces `loadPage(after)` and its "after this quest" query.
- `listenToQuestsChanges(onChange): Promise<() => void>`: calls `onChange` whenever a quest is created, edited or deleted in Realm, by this device or by a sync. Resolves to the unsubscribe. Replaces `watchQuests` and `QuestsChange`.

### `src/quests/store/QuestsStore.ts` (edited)

- Observable state: `quests` (`observableShallow`). Private plain fields `loadedCount`, starting at 0, and `isLoadingPage`.
- `isSyncing` getter from `QuestsSyncStore`.
- `start()`: reads the first page and sets `loadedCount` to it, then calls `listenToQuestsChanges` to read `loadedCount` quests again on every change.
- `loadNextPage()`: does nothing while a page is loading or when `quests` is shorter than `loadedCount`. Otherwise reads one more page and grows `loadedCount` only after the read succeeds.
- `createQuest(draft)`, `updateQuest(quest)`, `deleteQuest(id)`: repo write, then `questsSyncStore.sync()`; a failure goes to `ErrorAPI.log`.
- `refresh()`: `questsSyncStore.sync()`; on failure `ErrorAPI.show(error)`.

### `src/shared/store/StoreLoader.ts` (edited)

- Calls `questsStore.start()` instead of `load()`.

### `src/quests/store/QuestsStore.test.ts` (new)

- `QuestsRepo`, `QuestsSyncStore` and `ErrorAPI` are mocked with `jest.mock`.
- `start()` shows the first page.
- `loadNextPage()` reads one more page when the loaded quests are full, and nothing when every quest is loaded.
- A change in Realm reads the loaded quests again.
- A local write calls the repo, then `sync()`.
- A failed `refresh()` calls `ErrorAPI.show`.

## Decisions

- The store keeps no copy of the list logic: on any change it reads the first `loadedCount` quests again. The code says what it does, and it doesn't break when a sync moves, adds or removes quests anywhere in the list.
- The sort lives only in `QuestsRepo`: a custom sort later is a parameter of `loadQuests`, and the store doesn't change.
- Paging is "the first N quests", not "the quests after this one": the whole window is read again on every change, so nothing is skipped or shown twice, and no per-sort "after" query is needed.
- Every change re-reads up to `loadedCount` quests from local Realm: a few hundred rows at most, cheap next to the readability it buys.
- `listenToQuestsChanges` listens to the whole quests table, not the sorted list: the store only needs to know that something changed.
- `loadedCount` grows only after a read succeeds, so a failed read doesn't leave it ahead of the list and block paging. `isLoadingPage` is the lock while that read runs; `quests.length < loadedCount` still means every quest is loaded.
- `start()` instead of `load()`: it subscribes for the app's lifetime, like `NetworkStore.start()` and `QuestsSyncStore.start()`.
- `loadNextPage` and `refresh` are arrow fields, so the list can pass them unbound.
- `isOnline` isn't passed through: the screen reads it with `useNetworkStore()`.

## Out of scope

- The screen (slice 06).
- Whether a sync ever finished (`syncedAt`), for the empty states: added with the screen that reads it (slice 06).
