---
slice: 06
title: QuestsScreen list
status: implemented
depends_on: [05]
spec: ../spec.md
---

# Slice 06: QuestsScreen list

## Goal

`QuestsScreen` shows the quests as a scrolling list that reads the next page at the end, syncs on pull, and covers the empty and never-synced-offline states.

## Changes

### `package.json` (edited)

- Add `@shopify/flash-list` `2.3.2`.

### `src/quests/store/QuestsSyncStore.ts` (edited)

- Observable `syncedAt`, read from the sync meta by `loadSyncedAt()`.
- `start()` is async: loads `syncedAt` first, then starts the sync triggers.
- `fetchServerQuests()` loads `syncedAt` again after merging.

### `src/quests/store/QuestsStore.ts` (edited)

- `syncedAt` getter from `QuestsSyncStore`.

### `src/shared/store/StoreLoader.ts` (edited)

- Awaits `questsSyncStore.start()`.

### `src/quests/components/QuestItem/index.tsx` (new)

- Observer row with a fixed height (72): the sketch, the label, then `percentage% · xp XP`.
- The potion preset shows the potion image; other sketches show a placeholder square.

### `src/quests/components/QuestsList/index.tsx` (new)

- Observer `FlashList` over `questsStore.quests`, `keyExtractor={quest => quest.id}`.
- `onEndReached={questsStore.loadNextPage}`.
- `RefreshControl` with `refreshing={questsStore.isSyncing}` and `onRefresh={questsStore.refresh}`.

### `src/quests/screens/QuestsScreen.tsx` (edited)

- Reads `isOnline` from `useNetworkStore()`, the rest from `useQuestsStore()`.
- No quests, never synced, offline: "Connect to the internet to sync your quests".
- No quests, never synced, online: a centered spinner while the first sync runs.
- No quests after a sync: "No quests yet".
- Otherwise: `QuestsList`.

## Decisions

- The screen is an observer only to pick the state; `QuestsList` and `QuestItem` observe their own data.
- Message texts are placeholders: change them freely.
- FlashList `2.3.2`: v2 is JavaScript only and built for the New Architecture; 2.3.3 is under two weeks old.
- `syncedAt` lives in `QuestsSyncStore` next to `isSyncing`, and `QuestsStore` passes it through the same way: the screen reads sync state from one store.
- `StoreLoader` awaits the sync store's start so `syncedAt` is known before the screen picks a state.
- The potion image is reused from `PotionAnimated/res`: it is the only sketch asset so far.
- Checked on the running app with `agent-device` (paging on scroll, pull to refresh, the empty and offline states): the list's behavior depends on Realm, FlashList and the network together, which unit tests don't cover.

## Questions

**Q1. What does a quest row show: label, description, progress percentage, XP, the sketch?**
Answer: the sketch, label, progress and XP.

## Out of scope

- The sync state indicator (no design yet).
- Create and edit screens.
