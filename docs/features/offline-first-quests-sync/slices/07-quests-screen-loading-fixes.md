---
slice: 07
title: Splash waits for the loaded quests, first sync can be retried, loader instead of the list
status: implemented
depends_on: [06]
spec: ../spec.md
---

# Slice 07: Splash waits for the loaded quests, first sync can be retried, loader instead of the list

## Goal

After a relaunch the quests screen shows the quests from Realm right away, without flashing the first-sync spinner. When the first sync fails while online, the user isn't left with a spinner forever and can try again. With no quests on screen, a sync shows a loader in place of the list. With quests on screen, it shows a small sync indicator. A refresh shows the default pull-to-refresh spinner. An empty list shows the empty list component.

## Changes

### `src/shared/components/SplashScreen/index.tsx` (edited)

- Calls `storeLoader.loadData()` on mount, not after `REMOVE_DELAY_MS`.
- Two state flags, `isDataLoaded` and `isDelayPassed`. The splash hides when both are true.
- A failed `loadData()` goes to `ErrorAPI.show` and still sets `isDataLoaded`, so the app doesn't hang on the splash.

### `src/shared/components/Loader/index.tsx` (new)

- `Loader`: a centered `ActivityIndicator` in `colors.Primary`, filling its parent (`CommonStyles.flex1`, `CommonStyles.center`).

### `src/quests/store/QuestsStore.ts` (edited)

- Observable `isRefreshing` with a private `setRefreshing` action.
- `refresh()` sets `isRefreshing` to true before `sync()` and back to false in `finally`.

### `src/quests/hooks/QuestsList/useQuestsData.ts` (new)

- `useQuestsData()` reads `QuestsStore` and returns `{ quests, syncedAt, isLoading, isSyncIndicatorVisible, isRefreshing, loadNextPage, refresh }`.
- `isLoading`: no quests, `isSyncing` and not `isRefreshing`.
- `isSyncIndicatorVisible`: some quests, `isSyncing` and not `isRefreshing`.

### `src/quests/hooks/QuestsList/useQuestsListProps.tsx` (new)

- `useQuestsListProps({ quests, isRefreshing, onLoadNextPage, onRefresh })` returns `{ flashListProps }`.
- `flashListProps`: `data`, `renderItem` (renders `QuestItem`), `keyExtractor` (`quest.id`), `onEndReached`, `refreshControl` with `refreshing={isRefreshing}`, and `contentContainerStyle` with `paddingTop: topInset` and `paddingBottom: bottomInset` from `useSafeInsets()`.
- `renderItem`, `keyExtractor` and `flashListProps` are memoized with `useCallback` and `useMemo`.

### `src/quests/components/SyncIndicator/index.tsx` (new)

- `SyncIndicator`: `BreadLoafAnimated` and "Sync in progress..." in a row, absolutely positioned in the bottom right corner of its parent, `bottom: bottomInset` from `useSafeInsets()`.

### `src/shared/components/BreadLoafAnimated/index.tsx` (new)

- `BreadLoafAnimated`: plays the bread loaf sprite frames 1 → 2 → 1 → 3 in a loop with `useFrameCallback`, like `ChestBounce` in Stow.

### `src/quests/components/QuestsList/index.tsx` (removed)

- Its props move to `useQuestsListProps`.

### `src/quests/screens/QuestsScreen.tsx` (edited)

- The "Progress" title is removed.
- The root is a plain `View` instead of `SafeAreaView`.
- The screen renders the board and `QuestsContent`, an observer in the same file that picks the state.
- `QuestsContent` calls `useQuestsData()`, passes its result to `useQuestsListProps()`, reads `isOnline` from `useNetworkStore()`.
- No quests, never synced, offline: "Connect to the internet to sync your quests", as before.
- `isLoading`: `Loader` instead of the list.
- No quests, never synced, not loading: "Couldn't load your quests" and a Retry `Button` with `onPressAsync={refresh}`.
- Otherwise: `FlashList` with `{...flashListProps}` and `ListEmptyComponent` saying "You have no active quests".
- `SyncIndicator` over the list while `isSyncIndicatorVisible`; the list and the indicator share a `flex1` `View`.
- The "No quests yet" message and the inline centered spinner are removed.

## Decisions

- Loading starts on mount and the delay runs next to it: the potion animation still plays in full, and Realm is read while it plays.
- Two flags instead of awaiting a stored promise: the repo rule is no stored promises.
- The failed state is "never synced and not syncing": `isSyncing` and `syncedAt` already say it, so no new store field.
- Retry uses `Button` with `onPressAsync`: it already shows its own loading state, and the press counts as a refresh, so the screen keeps the button instead of switching to `Loader`.
- `RefreshControl` is only for a refresh: background syncs bound to `isSyncing` made the list spin without a pull.
- `isRefreshing` lives in `QuestsStore`, not `QuestsSyncStore`: only `refresh()` knows the sync came from a pull.
- Data and list props are split into `useQuestsData` and `useQuestsListProps`, like `useChatsData` and `useChatListProps` in `mobile-app-react-native`: the screen picks the state, the hooks own reading and list wiring.
- Whether quests are on screen picks `Loader` or `SyncIndicator`, not who started the sync: with nothing to show the user waits, with quests the sync should go almost unnoticed.
- `SyncIndicator` sits in the screen's bottom right corner over the list: there is no header or sidebar yet, and it doesn't move the rows.
- The list and `SyncIndicator` share a `View`, so the indicator is positioned against the list area.
- Safe area goes into the list's content padding, not a `SafeAreaView` around it: a wrapped list cuts rows off at the top and bottom edges.
- No skeleton rows in `data` while loading, unlike `useChatListProps`: `Loader` replaces the whole list.
- `QuestsList` is removed and the screen renders `FlashList` directly, like `ChatsTab`: the component would only spread the props.
- `ListEmptyComponent` is passed by the screen, like `ChatsTab`: pull to refresh still works on an empty list.
- The hooks live in `src/quests/hooks/QuestsList/`: same layout as `infra/hooks/ChatList/`.
- `QuestsContent` is the observer, not the screen: the states are early returns of a component instead of a render function, and only it re-renders on store changes.
- `Loader` is in `shared/components`: it has nothing quest-specific and other screens will need it.
- No loader for pages: they read Realm only and finish at once, and `QuestsStore` already locks `loadNextPage`, so no `useLoadMoreOnEnd`.

## Questions

**Q1. When the first sync fails while online, what does the screen say: "Couldn't load your quests" with a Retry button, or something else?**
Answer: "Couldn't load your quests" with a Retry button.

## Out of scope

- Telling apart a server error from a slow network on the first sync.
- A designed loader (no design yet): `Loader` is a plain `ActivityIndicator` for now.
- Moving the sync indicator into a sidebar.
