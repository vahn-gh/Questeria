---
slice: 01
title: Quest data model, outbox and sync meta in Realm
status: implemented
depends_on: []
spec: ../spec.md
---

# Slice 01: Quest data model, outbox and sync meta in Realm

## Goal

Realm gets the tables the sync needs: quests with `createdAt` / `updatedAt`, the outbox, and the sync token. The old cursor-feed code is removed.

## Changes

### `src/quests/types/Quests.ts` (edited)

- `Quest` gets `createdAt: Date` and `updatedAt?: Date` (missing until the server has saved the quest).
- `QuestDraft = Omit<Quest, 'id' | 'createdAt' | 'updatedAt'>`: what a create screen passes in.

### `src/quests/types/QuestSync.ts` (new)

- `LocalUpdateType` enum: `Upsert = 'Upsert'`, `Delete = 'Delete'`, with the comments from the spec.

### `src/quests/services/schemas/QuestsSchema.ts` (edited)

- Remove `position`.
- Add `createdAt: { type: 'date', indexed: true }` and `updatedAt: 'date?'`.

### `src/quests/services/schemas/QuestOutboxSchema.ts` (new)

- Realm `QuestOutbox`: `questId` (primary key), `type` (`LocalUpdateType`), `queuedAt` (`date`).

### `src/quests/services/schemas/SyncMetaSchema.ts` (new, replaces `QuestsFeedMetaSchema.ts`)

- Realm `SyncMeta`, single row with `id = SYNC_META_ID` (`'quests'`): `syncToken: 'string?'`, `syncedAt: 'date?'`.
- `SyncMeta` type for callers: `{ syncToken: string | null; syncedAt: Date | null }`.

### `src/quests/services/QuestsFeedMetaSchema.ts` (deleted)

### `src/shared/database/Database.ts` (edited)

- Schemas: `QuestsSchema`, `QuestOutboxSchema`, `SyncMetaSchema`. `schemaVersion: 3`.

### `src/quests/services/adapters/QuestRowAdapter.ts` (edited)

- `formatToRealm(quest)` drops the `position` argument and maps `createdAt` / `updatedAt`.
- `formatToQuest(row)` maps them back.

### `src/quests/services/adapters/QuestRowAdapter.test.ts` (edited)

- Round trip keeps `createdAt` and `updatedAt`. The position test is removed.

### `src/quests/constants/constraints.ts` (edited)

- `QUESTS_BATCH_SIZE` becomes `QUESTS_PAGE_SIZE = 15`. Add `QUESTS_BATCH_LIMIT = 100`.

### `src/quests/services/mockQuests.ts` (edited)

- Each mock quest gets `createdAt`, one minute apart, so the code compiles until slice 02 replaces the file.

### `src/quests/services/repos/QuestsRepo.ts` (edited)

- Remove `loadSaved()`, `load()` and the constructor; slice 03 adds the real methods.

### `src/shared/database/AbstractRepo.ts` (edited)

- Only `db` and `getAvailableInstance()` stay: returns the Realm instance or throws `Error('Database unavailable')`.

### `src/shared/utils/realm.ts` (deleted)

- `convertToArray` is unused: `QuestRowAdapter` converts rows.

### `src/quests/store/QuestsStore.ts` (edited)

- `load()` is empty until slice 05.

## Decisions

- `AbstractRepo` keeps only what every repo needs: its old `save()` / `load()` wiped and read whole tables, which the sync must never do.

- `deleteRealmIfMigrationNeeded` stays on: there are no users yet, so dropping the dev database on a schema change is fine.
- `QuestDraft` lives here, not in slice 03: it's part of the quest model.
- `updatedAt` is optional: a quest created offline has never been saved by the server.

## Out of scope

- Reading and writing these tables (slice 03).
