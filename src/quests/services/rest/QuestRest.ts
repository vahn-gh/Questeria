import { HttpStatusCode, isAxiosError } from 'axios'
import { singleton } from 'tsyringe'

import { AbstractRest } from 'shared/services/AbstractRest'

import { LocalUpdate, QuestsBatch } from '../../types/QuestSync'
import {
  QuestSyncAdapter,
  QuestsBatchResponse,
} from '../adapters/QuestSyncAdapter'

@singleton()
export class QuestRest extends AbstractRest {
  /** @throws {Error} */
  async getQuestsSince(syncToken: string | null): Promise<QuestsBatch> {
    const { data } = await this.api.get<QuestsBatchResponse>('/sync/quests', {
      params: {
        sync_token: syncToken ?? undefined,
      },
    })

    return QuestSyncAdapter.formatQuestsBatch(data)
  }

  /** @throws {Error} */
  async postLocalUpdates(updates: LocalUpdate[]): Promise<void> {
    QuestSyncAdapter.validateLocalUpdates(updates)

    await this.api.post('/sync/quests', {
      updates: QuestSyncAdapter.formatLocalUpdates(updates),
    })
  }

  isSyncTokenExpired(error: unknown) {
    return isAxiosError(error) && error.response?.status === HttpStatusCode.Gone
  }
}
