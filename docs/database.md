# Realm database

Questeria stores quests, pending local updates, and sync metadata on the device. [`Database.ts`](../src/shared/database/Database.ts) opens Realm at path `questeria` with schema version `6`.

`deleteRealmIfMigrationNeeded` is disabled to protect local data, including unsent local updates. When changing the schema, bump `schemaVersion` and add a migration to [`DatabaseMigrations.ts`](../src/shared/database/DatabaseMigrations.ts) if existing data needs to be transformed. If the migration fails, Realm fails to open rather than deleting the file.

## Schema diagram

```mermaid
erDiagram
    Quest {
        string id PK
        string label
        string description "optional"
        double percentage "default 0"
        int xp "default 0"
        string sketchKind
        string sketchPreset "optional"
        string sketchDrawing "optional"
        date createdAt "indexed"
        date updatedAt "optional"
    }

    QuestOutbox {
        string questId PK
        string type
        date queuedAt
    }

    SyncMeta {
        string id PK
        string syncToken "optional"
        date syncedAt "optional"
    }

    Quest |o..o| QuestOutbox : "matches by quest ID"
```

The dashed line is a lookup by string ID, not a Realm object link. A quest can exist without an Outbox row, and a `Delete` row can remain after the quest is removed.

## Realm schema definitions

These are the registered Realm object schemas. A `?` suffix marks an optional property.

### `Quest` ([`QuestsSchema.ts`](../src/quests/services/schemas/QuestsSchema.ts))

Stores one quest per ID so the app can display quests offline. Each row holds the quest’s label, description, progress, XP, sketch, and timestamps.

```ts
{
  name: 'Quest',
  primaryKey: 'id',
  properties: {
    id: 'string',
    label: 'string',
    description: 'string?',
    percentage: { type: 'double', default: 0 },
    xp: { type: 'int', default: 0 },
    sketchKind: 'string',
    sketchPreset: 'string?',
    sketchDrawing: 'string?',
    createdAt: { type: 'date', indexed: true },
    updatedAt: 'date?',
  },
}
```

`sketchKind` is `Preset` or `Drawn`. A preset uses `sketchPreset` (`Potion` or `Landscape`); a drawing uses `sketchDrawing` (base64-encoded PencilKit data).

### `QuestOutbox` ([`QuestOutboxSchema.ts`](../src/quests/services/schemas/QuestOutboxSchema.ts))

Stores local updates waiting to be sent to the server. Each row records which quest changed, what to send (`Upsert` or `Delete`), and when the update was queued.

```ts
{
  name: 'QuestOutbox',
  primaryKey: 'questId',
  properties: {
    questId: 'string',
    type: 'string',
    queuedAt: 'date',
  },
}
```

The Outbox holds at most one local update per quest. The app writes the quest and its Outbox entry in the same transaction. An `Upsert` reads the current quest when preparing the local update; a `Delete` needs only `questId`.

### `SyncMeta` ([`SyncMetaSchema.ts`](../src/quests/services/schemas/SyncMetaSchema.ts))

Stores the sync token so the next fetch can resume where the last one left off, and records when the last fetch finished.

```ts
{
  name: 'SyncMeta',
  primaryKey: 'id',
  properties: {
    id: 'string',
    syncToken: 'string?',
    syncedAt: 'date?',
  },
}
```

Quest sync uses one row with ID `quests`. Each batch merge saves the next opaque sync token and skips quests with a local update in the Outbox. `syncedAt` only changes when the fetch finishes, including after applying a server snapshot.
