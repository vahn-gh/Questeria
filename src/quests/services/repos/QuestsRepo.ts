import Realm from 'realm'
import { container, singleton } from 'tsyringe'
import { v4 as uuidv4 } from 'uuid'

import { AbstractRepo } from 'shared/database/AbstractRepo'

import { LocalUpdateType } from '../../types/QuestSync'
import { Quest, QuestDraft } from '../../types/Quests'
import { QuestRealmAdapter } from '../adapters/QuestRealmAdapter'
import { QuestOutboxDao } from '../dao/QuestOutboxDao'
import { QuestRowsDao } from '../dao/QuestRowsDao'
import { QuestsSchema } from '../schemas/QuestsSchema'

const QUESTS_SORT: [string, boolean][] = [
  ['createdAt', true],
  ['id', true],
]

@singleton()
export class QuestsRepo extends AbstractRepo {
  private questRealmAdapter = container.resolve(QuestRealmAdapter)
  private questRowsDao = container.resolve(QuestRowsDao)
  private questOutboxDao = container.resolve(QuestOutboxDao)

  async loadQuests(count: number): Promise<Quest[]> {
    const realm = await this.getAvailableInstance()

    return this.getSortedQuests(realm)
      .slice(0, count)
      .map(row => this.questRealmAdapter.formatToQuest(row))
  }

  async listenToQuestsChanges(onChange: () => void): Promise<() => void> {
    const realm = await this.getAvailableInstance()
    const rows = realm.objects(QuestsSchema)

    rows.addListener(onChange)

    return () => rows.removeListener(onChange)
  }

  async createQuest(draft: QuestDraft): Promise<Quest> {
    const realm = await this.getAvailableInstance()
    const quest: Quest = {
      ...draft,
      id: uuidv4(),
      createdAt: new Date(),
    }

    realm.write(() => {
      this.questRowsDao.save(realm, quest)
      this.questOutboxDao.queue(realm, quest.id, LocalUpdateType.Upsert)
    })

    return quest
  }

  async updateQuest(quest: Quest): Promise<void> {
    const realm = await this.getAvailableInstance()

    realm.write(() => {
      this.questRowsDao.save(realm, quest)
      this.questOutboxDao.queue(realm, quest.id, LocalUpdateType.Upsert)
    })
  }

  async deleteQuest(id: string): Promise<void> {
    const realm = await this.getAvailableInstance()

    realm.write(() => {
      this.questRowsDao.remove(realm, id)
      this.questOutboxDao.queue(realm, id, LocalUpdateType.Delete)
    })
  }

  private getSortedQuests(realm: Realm) {
    return realm.objects(QuestsSchema).sorted(QUESTS_SORT)
  }
}
