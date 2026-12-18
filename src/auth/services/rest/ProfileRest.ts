import { singleton } from 'tsyringe'

import { AbstractRest } from 'shared/services/AbstractRest'

import type { SignedInAccountProfile } from '../../types/Auth'

type SignedInAccountProfileResponse = {
  account_id: string
  username: string | null
  display_name: string | null
}

@singleton()
export class ProfileRest extends AbstractRest {
  /** @throws {Error} */
  async getAccountProfile(
    sessionToken: string,
    signal?: AbortSignal
  ): Promise<SignedInAccountProfile> {
    const {
      data: { account_id, username, display_name },
    } = await this.api.get<SignedInAccountProfileResponse>('/me', {
      headers: { Authorization: `Bearer ${sessionToken}` },
      signal,
    })

    return {
      accountId: account_id,
      username,
      displayName: display_name,
    }
  }
}
