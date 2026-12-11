import { LocalUpdate, LocalUpdateType } from '../../types/QuestSync'
import { Quest, QuestSketchKind, QuestSketchPreset } from '../../types/Quests'
import { QuestSyncAdapter } from './QuestSyncAdapter'

const QUEST_ID = '8d8030ef-52d3-4f13-89a8-850b3276be40'
const DELETED_ID = '94032e11-a48f-49fd-bf84-4b4513a746fe'
const CREATED_AT = '2026-10-01T10:00:00.000Z'
const UPDATED_AT = '2026-10-02T10:00:00.000Z'
const SYNC_TOKEN = 'opaque+/='

const SKETCH = {
  kind: QuestSketchKind.Preset,
  preset: QuestSketchPreset.Potion,
} as const

const QUEST: Quest = {
  id: QUEST_ID,
  label: 'Collect herbs',
  description: 'For a potion',
  percentage: 40,
  sketch: SKETCH,
  xp: 10,
  createdAt: new Date(CREATED_AT),
  updatedAt: new Date(UPDATED_AT),
}

const SAVED_QUEST = {
  id: QUEST_ID,
  label: QUEST.label,
  description: null,
  percentage: QUEST.percentage,
  sketch: SKETCH,
  xp: QUEST.xp,
  created_at: CREATED_AT,
  updated_at: '2026-10-02T12:00:00+02:00',
}

const BATCH = {
  quests: [SAVED_QUEST],
  deleted_ids: [DELETED_ID],
  next_sync_token: SYNC_TOKEN,
  has_more: true,
}

const expectedQuest: Quest = {
  ...QUEST,
  description: undefined,
}

const expectedBatch = {
  quests: [expectedQuest],
  deletedIds: [DELETED_ID],
  nextSyncToken: SYNC_TOKEN,
  hasMore: true,
}

const deleteUpdate: LocalUpdate = {
  type: LocalUpdateType.Delete,
  id: DELETED_ID,
}

const createUpsert = (overrides: Partial<Quest> = {}): LocalUpdate => {
  const quest: Quest = {
    ...QUEST,
    ...overrides,
  }
  const update: LocalUpdate = {
    type: LocalUpdateType.Upsert,
    quest,
  }

  return update
}

describe('QuestSyncAdapter', () => {
  describe('formatQuestsBatch', () => {
    it('maps server fields, converts timestamps to Dates, and normalizes null descriptions', () => {
      expect(QuestSyncAdapter.formatQuestsBatch(BATCH)).toStrictEqual(
        expectedBatch
      )
    })
  })

  describe('formatLocalUpdates', () => {
    it('preserves update order and serializes the upsert creation date as UTC', () => {
      const label = '🧪'.repeat(32)
      const upsert = createUpsert({ label })

      expect(
        QuestSyncAdapter.formatLocalUpdates([upsert, deleteUpdate])
      ).toStrictEqual([
        {
          type: LocalUpdateType.Upsert,
          quest: {
            id: QUEST_ID,
            label,
            description: QUEST.description,
            percentage: QUEST.percentage,
            sketch: SKETCH,
            xp: QUEST.xp,
            created_at: CREATED_AT,
          },
        },
        deleteUpdate,
      ])
    })

    it('does not validate fields when formatting', () => {
      const updates = QuestSyncAdapter.formatLocalUpdates([
        createUpsert({ label: '', percentage: 101 }),
      ])

      expect(updates[0]).toMatchObject({
        quest: { label: '', percentage: 101 },
      })
    })
  })

  describe('validateLocalUpdates', () => {
    it('accepts valid upserts and deletes', () => {
      expect(() =>
        QuestSyncAdapter.validateLocalUpdates([createUpsert(), deleteUpdate])
      ).not.toThrow()
    })

    const invalidUpserts: [string, Partial<Quest>, string][] = [
      ['an invalid UUID', { id: 'not-a-uuid' }, 'Invalid quest UUID'],
      ['an empty label', { label: '' }, 'Invalid quest label length'],
      [
        'a label over 32 characters',
        { label: '🧪'.repeat(33) },
        'Invalid quest label length',
      ],
      [
        'a fractional percentage',
        { percentage: 4.5 },
        'Invalid quest percentage',
      ],
      [
        'a percentage over 100',
        { percentage: 101 },
        'Invalid quest percentage',
      ],
      ['negative XP', { xp: -1 }, 'Invalid quest XP'],
      ['XP over the API limit', { xp: 2_147_483_648 }, 'Invalid quest XP'],
      [
        'an invalid creation date',
        { createdAt: new Date(NaN) },
        'Invalid quest creation date',
      ],
    ]

    it.each(invalidUpserts)(
      'rejects an upsert with %s',
      (_, overrides, message) => {
        expect(() =>
          QuestSyncAdapter.validateLocalUpdates([
            deleteUpdate,
            createUpsert(overrides),
          ])
        ).toThrow(message)
      }
    )

    it('rejects a delete with an invalid quest UUID', () => {
      expect(() =>
        QuestSyncAdapter.validateLocalUpdates([
          { type: LocalUpdateType.Delete, id: 'not-a-uuid' },
        ])
      ).toThrow('Invalid quest UUID')
    })
  })
})
