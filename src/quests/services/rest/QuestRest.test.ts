import { Api } from 'shared/services/AbstractRest'

import { LocalUpdateType } from '../../types/QuestSync'
import { QuestRest } from './QuestRest'

jest.mock('shared/services/AbstractRest', () => {
  const api = { post: jest.fn() }

  return {
    Api: api,
    AbstractRest: class {
      readonly api = api
    },
  }
})

it('rejects invalid local updates without posting them', async () => {
  const questRest = new QuestRest()

  await expect(
    questRest.postLocalUpdates([
      { type: LocalUpdateType.Delete, id: 'not-a-uuid' },
    ])
  ).rejects.toThrow('Invalid quest UUID')

  expect(Api.post).not.toHaveBeenCalled()
})
