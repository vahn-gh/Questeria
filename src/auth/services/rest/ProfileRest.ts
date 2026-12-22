import { singleton } from 'tsyringe'

import { AbstractRest } from 'shared/services/AbstractRest'

import type { SignedInAccountProfile } from '../../types/Auth'
import {
  AuthAdapter,
  type SignedInAccountProfileResponse,
} from '../adapters/AuthAdapter'

@singleton()
export class ProfileRest extends AbstractRest {
  /** @throws {Error} */
  async getAccountProfile(
    accessToken: string,
    signal?: AbortSignal
  ): Promise<SignedInAccountProfile> {
    const { data } = await this.api.get<SignedInAccountProfileResponse>('/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal,
    })

    return AuthAdapter.formatAccountProfile(data)
  }
}
