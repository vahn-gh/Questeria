import {
  QUEST_LABEL_LENGTH,
  QUEST_PERCENTAGE_RANGE,
} from '../../constants/constraints'
import {
  LocalUpdate,
  LocalUpdateType,
  QuestsBatch,
} from '../../types/QuestSync'
import { Quest, QuestSketch } from '../../types/Quests'

interface QuestToSave {
  id: string
  label: string
  description?: string | null
  percentage: number
  sketch: QuestSketch
  xp: number
  created_at: string
}

interface SavedQuest extends QuestToSave {
  updated_at: string
}

export interface QuestsBatchResponse {
  quests: SavedQuest[]
  deleted_ids: string[]
  next_sync_token: string
  has_more: boolean
}

type LocalUpdateRequest =
  | { type: LocalUpdateType.Upsert; quest: QuestToSave }
  | { type: LocalUpdateType.Delete; id: string }

const MAX_QUEST_XP = 2_147_483_647
const QUEST_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export class QuestSyncAdapter {
  static formatQuestsBatch(response: QuestsBatchResponse): QuestsBatch {
    return {
      quests: response.quests.map(QuestSyncAdapter.formatSavedQuest),
      deletedIds: response.deleted_ids,
      nextSyncToken: response.next_sync_token,
      hasMore: response.has_more,
    }
  }

  /** @throws {Error} */
  static validateLocalUpdates(updates: LocalUpdate[]): void {
    updates.forEach(QuestSyncAdapter.validateLocalUpdate)
  }

  /** @throws {RangeError} */
  static formatLocalUpdates(updates: LocalUpdate[]): LocalUpdateRequest[] {
    return updates.map(QuestSyncAdapter.formatLocalUpdate)
  }

  private static formatSavedQuest(savedQuest: SavedQuest): Quest {
    const quest: Quest = {
      id: savedQuest.id,
      label: savedQuest.label,
      description: savedQuest.description ?? undefined,
      percentage: savedQuest.percentage,
      sketch: savedQuest.sketch,
      xp: savedQuest.xp,
      createdAt: new Date(savedQuest.created_at),
      updatedAt: new Date(savedQuest.updated_at),
    }

    return quest
  }

  private static isIntegerInRange(value: number, min: number, max: number) {
    return Number.isInteger(value) && value >= min && value <= max
  }

  /** @throws {Error} */
  private static validateQuestToSave(quest: Quest): void {
    const labelLength = Array.from(quest.label).length

    if (labelLength === 0 || labelLength > QUEST_LABEL_LENGTH) {
      throw new Error('Invalid quest label length')
    }

    if (
      !QuestSyncAdapter.isIntegerInRange(
        quest.percentage,
        0,
        QUEST_PERCENTAGE_RANGE
      )
    ) {
      throw new Error('Invalid quest percentage')
    }

    if (!QuestSyncAdapter.isIntegerInRange(quest.xp, 0, MAX_QUEST_XP)) {
      throw new Error('Invalid quest XP')
    }

    if (
      !QuestSyncAdapter.isIntegerInRange(
        quest.createdAt.getUTCFullYear(),
        1,
        9999
      )
    ) {
      throw new Error('Invalid quest creation date')
    }
  }

  /** @throws {Error} */
  private static validateLocalUpdate(update: LocalUpdate): void {
    const id =
      update.type === LocalUpdateType.Delete ? update.id : update.quest.id

    if (!QUEST_UUID_PATTERN.test(id)) {
      throw new Error('Invalid quest UUID')
    }

    if (update.type === LocalUpdateType.Upsert) {
      QuestSyncAdapter.validateQuestToSave(update.quest)
    }
  }

  /** @throws {RangeError} */
  private static formatQuestToSave(quest: Quest): QuestToSave {
    const questToSave: QuestToSave = {
      id: quest.id,
      label: quest.label,
      description: quest.description,
      percentage: quest.percentage,
      sketch: quest.sketch,
      xp: quest.xp,
      created_at: quest.createdAt.toISOString(),
    }

    return questToSave
  }

  /** @throws {RangeError} */
  private static formatLocalUpdate(update: LocalUpdate): LocalUpdateRequest {
    if (update.type === LocalUpdateType.Delete) {
      return update
    }

    const request: LocalUpdateRequest = {
      type: update.type,
      quest: QuestSyncAdapter.formatQuestToSave(update.quest),
    }

    return request
  }
}
