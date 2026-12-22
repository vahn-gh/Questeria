---
slice: 02
title: Sync API and mock server
status: implemented
depends_on: [01]
spec: ../spec.md
---

# Slice 02: Sync API and mock server

## Goal

`QuestRest` gets the two sync calls from the spec, served by an in-memory mock server that behaves like the real one: sync numbers, base64 tokens, pages.

## Changes

### `src/quests/services/rest/QuestRest.ts` (edited)

- Remove `getQuests`, `GetQuestsRequest`, `GetQuestsResponse`.
- `QuestsBatch`: `{ quests: Quest[]; deletedIds: string[]; nextSyncToken: string; hasMore: boolean }`.
- `LocalUpdate`: `{ type: LocalUpdateType.Upsert; quest: Quest } | { type: LocalUpdateType.Delete; id: string }`.
- `getQuestsSince(syncToken: string | null): Promise<QuestsBatch>`: one batch of up to `QUESTS_BATCH_LIMIT` changed quests.
- `postLocalUpdates(updates: LocalUpdate[]): Promise<void>`.
- Both call `MockQuestsServer` with `MOCK_LATENCY_MS` delay until the backend exists.

### `src/quests/services/mocks/MockQuestsServer.ts` (new, replaces `mockQuests.ts`)

- `@singleton()` class holding `quests: Map<string, Quest>` and a sync log: `{ number, questId }[]`, numbers counting up from 1.
- Starts with 50 seeded quests, each logged as one sync, `createdAt` spaced one minute apart.
- `pull(since, limit)`: decodes `since` (`atob`, missing = 0), takes the log entries after it, keeps only the latest entry per quest, returns the first `limit` of them. A quest still in `quests` goes to `quests`, a missing one to `deletedIds`. `nextSyncToken` = `btoa` of the last returned number (or of `since` when nothing changed). `hasMore` = more entries left.
- `push(syncs)`: upsert sets `updatedAt = new Date()` and stores the quest; delete removes it (unknown id: nothing). Each sync appends one log entry.
- A token that doesn't decode to a number throws `Error('Invalid sync token')`.

### `src/quests/services/mockQuests.ts` (deleted)

### `src/quests/services/mocks/MockQuestsServer.test.ts` (new)

- A pull without a token returns 50 quests over pages of `limit`, then `hasMore: false`.
- A pull with the last token returns nothing and the same token.
- After a push, the next pull returns only the upserted quest and the deleted id.
- Editing a quest twice returns it once.

## Decisions

- The mock is a separate class, not inline in `QuestRest`: the real calls replace `QuestRest`'s bodies and the mock file is deleted, nothing else changes.
- The mock never answers `410`: it keeps its whole log. The `410` path is tested with a mocked `QuestRest` in slice 04.
- `btoa` / `atob` are global in React Native and Node, so no base64 dependency.

## Out of scope

- The real HTTP calls and date parsing from JSON (backend feature).
