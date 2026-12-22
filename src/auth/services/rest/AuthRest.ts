import { singleton } from 'tsyringe'

import { AbstractRest } from 'shared/services/AbstractRest'

import type {
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../../types/Auth'
import {
  AuthAdapter,
  type IssuedSessionTokenResponse,
} from '../adapters/AuthAdapter'

@singleton()
export class AuthRest extends AbstractRest {
  get apiOrigin() {
    return this.api.defaults.baseURL
  }

  /** @throws {Error} */
  async register(registration: RegisterWithPasswordInput): Promise<string> {
    const { data } = await this.api.post<IssuedSessionTokenResponse>(
      '/auth/register',
      AuthAdapter.formatRegistration(registration)
    )

    return AuthAdapter.readSessionToken(data)
  }

  /** @throws {Error} */
  async signIn(credentials: SignInWithPasswordInput): Promise<string> {
    const { data } = await this.api.post<IssuedSessionTokenResponse>(
      '/auth/sign-in',
      credentials
    )

    return AuthAdapter.readSessionToken(data)
  }

  /** @throws {Error} */
  async signOut(sessionToken: string): Promise<void> {
    await this.api.post('/auth/sign-out', undefined, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    })
  }
}
