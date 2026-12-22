# Offline-first quests with sync

Status: implemented
Branch: `feat/offline-first-data`

See the [Realm database notes](../../database.md).

## Goal

The app works fully offline: quests are read from and written to Realm. When there is internet, a sync sends local updates to the server and brings back only what changed on the server. The cache is never wiped and never downloaded twice.

## How it works

- **Read:** the list reads quests from Realm, one page (15) at a time as the user scrolls. Reading never touches the network.
- **Write:** create, edit and delete change Realm right away and add a local update to the outbox.
- **Sync:** send the outbox's local updates, then fetch batches since the last sync token and merge them into Realm; the list follows Realm.

## Server contract

See the [backend sync routes](https://github.com/vahn-gh/Questeria_Backend/blob/main/quest_sync/router.py) or open `/docs` on the running API.

```
GET /sync/quests?sync_token=<sync token>&limit=100
-> { quests: Quest[], deleted_ids: string[], next_sync_token: string, has_more: boolean }

POST /sync/quests
{ updates: [{ type: LocalUpdateType.Upsert, quest: Quest } | { type: LocalUpdateType.Delete, id: string }] }
-> 204
```

```ts
enum LocalUpdateType {
  // creates the quest, or replaces it if the id already exists
  Upsert = 'Upsert',
  // deletes the quest by id; an unknown id is ignored
  Delete = 'Delete',
}
```

- The sync token is the server's sync number, base64-encoded (`"MTg0Mg"` = sync 1842). The client never decodes it.
- `sync_token` omitted: everything. Each response is one batch; the client asks again with `next_sync_token` while `has_more` is `true`.
- `410 Gone`: the sync token is too old (the server no longer has deletions that far back). The client fetches a server snapshot.
- Upsert and delete are idempotent, so sending local updates can be retried safely.
- Every quest has `id` (UUID, created on the client), `createdAt` (set on the client) and `updatedAt` (set by the server).

## Local data (Realm)

- `Quest`: the quest fields plus `createdAt` and `updatedAt`. The list is ordered newest first: `createdAt` descending, then `id`.
- `QuestOutbox` (the outbox): `questId` (primary key), `type` (`LocalUpdateType`), `queuedAt`. Each row is a local update not yet sent to the server: added when the user changes a quest, removed once it's sent. At most one row per quest, so repeated edits stay one local update.
- `SyncMeta` (single row): `syncToken`, `syncedAt`.

## Sync rules

- Triggers: app start, app back to foreground, internet back, a local write, pull-to-refresh.
- One sync at a time. A trigger during a sync runs one more sync after it.
- Send: sends every local update in the outbox (the upsert payload is the current Realm row). After success, a row is removed only if its `queuedAt` didn't change while sending.
- Merge: a fetched quest that has a local update in the outbox is skipped: the local update is newer and goes out with the next send.
- Each batch is merged together with its sync token in one Realm transaction, so an interrupted fetch resumes where it stopped.
- First launch is a normal fetch without a sync token, so it also resumes batch by batch.
- Server snapshot (`410` only): fetches all batches, then in one transaction replaces the quests that have no local update and saves the sync token.
- A failed sync changes nothing and retries on the next trigger.

## App parts

- `QuestRest`: `getQuestsSince(syncToken)` and `postLocalUpdates(updates)`. Serves an in-memory mock server until the backend exists.
- `QuestsRepo`: reads the loaded quests from Realm, tells when quests change, writes user edits together with their local updates in the outbox.
- `QuestSyncRepo`: loads and removes local updates, merges batches, replaces with a server snapshot.
- `QuestsSyncStore`: runs a sync (send local updates, then fetch and merge batches), keeps one sync at a time, listens to the triggers.
- `QuestsStore`: holds the loaded quests, grows them by a page on scroll, and reads them again from Realm whenever a quest changes. Exposes sync state (syncing, offline, `syncedAt`) for a future indicator.
- `QuestsScreen`: the list, pull-to-refresh, empty state. Nothing synced yet and offline: a message asking to connect to the internet to sync.

## Out of scope

- The quest create and edit screens. This feature adds the repo methods they will call.
- The sync state indicator UI (no design yet).
- Realtime notifications from the server.
- A real backend and login: the next feature. Until then there is one user.

## Questions

**Q1. Is the list ordered newest first or oldest first?**
Answer: newest first

**Q2. When the same quest is changed on two devices while offline, is it OK that the change synced last wins?**
Answer: yes

**Q3. Should the user see sync state (syncing, offline, last synced time)? If yes, where?**
Answer: yes. There's no design for this yet.

**Q4. On a fresh install with no internet the list is empty: show "No quests yet", or a message that quests will appear once online?**
Answer: That's a good question, I'd hope there won't be such case, but if there is then we can show some kind of message asking connect to the internet to sync
