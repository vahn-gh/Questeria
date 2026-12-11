import type Realm from 'realm'

import { QuestOutboxSchema } from 'src/quests/services/schemas/QuestOutboxSchema'
import { QuestsSchema } from 'src/quests/services/schemas/QuestsSchema'
import {
  SYNC_META_ID,
  SyncMetaSchema,
} from 'src/quests/services/schemas/SyncMetaSchema'

export const migrateDatabase = (oldRealm: Realm, newRealm: Realm) => {
  if (oldRealm.schemaVersion < 6) {
    removeMockQuests(newRealm)
  }
}

const removeMockQuests = (realm: Realm) => {
  const outboxQuestIds = realm
    .objects(QuestOutboxSchema)
    .map(row => row.questId)
  const quests = realm.objects(QuestsSchema)
  const mockQuests =
    outboxQuestIds.length === 0
      ? quests
      : quests.filtered('NOT (id IN $0)', outboxQuestIds)
  const syncMeta = realm.objectForPrimaryKey(SyncMetaSchema, SYNC_META_ID)

  realm.delete(mockQuests)

  if (syncMeta !== null) {
    realm.delete(syncMeta)
  }
}
