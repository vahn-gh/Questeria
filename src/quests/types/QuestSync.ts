import { Quest } from './Quests'

export enum LocalUpdateType {
  // creates the quest, or replaces it if the id already exists
  Upsert = 'Upsert',
  // deletes the quest by id; an unknown id is ignored
  Delete = 'Delete',
}

export interface QuestsBatch {
  quests: Quest[]
  deletedIds: string[]
  nextSyncToken: string
  hasMore: boolean
}

export type LocalUpdate =
  | { type: LocalUpdateType.Upsert; quest: Quest }
  | { type: LocalUpdateType.Delete; id: string }

export interface ServerSnapshot {
  quests: Quest[]
  syncToken: string
}
