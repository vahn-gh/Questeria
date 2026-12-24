import { HttpStatusCode } from 'axios'
import { singleton } from 'tsyringe'

import { AppError } from 'shared/error/AppError'
import { ErrorSlug } from 'shared/error/ErrorSlug'
import { AbstractRest } from 'shared/services/AbstractRest'

import type { SessionTokens } from '../../session/types'
import type {
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../../types/Auth'
import {
  type AccessTokenResponse,
  AuthAdapter,
  type SessionTokensResponse,
} from '../adapters/AuthAdapter'

@singleton()
export class AuthRest extends AbstractRest {
  get apiOrigin() {
    return this.api.defaults.baseURL
  }

  /** @throws {Error} */
  async register(
    registration: RegisterWithPasswordInput
  ): Promise<SessionTokens> {
    const { data } = await this.api.post<SessionTokensResponse>(
      '/auth/register',
      AuthAdapter.formatRegistration(registration)
    )

    return AuthAdapter.readSessionTokens(data)
  }

  /** @throws {Error} */
  async signIn(credentials: SignInWithPasswordInput): Promise<SessionTokens> {
    const { data } = await this.api.post<SessionTokensResponse>(
      '/auth/sign-in',
      credentials
    )

    return AuthAdapter.readSessionTokens(data)
  }

  async refresh(refreshToken: string, signal?: AbortSignal): Promise<string> {
    const { data } = await this.api.post<AccessTokenResponse>(
      '/auth/refresh',
      AuthAdapter.formatRefresh(refreshToken),
      { signal }
    )

    return AuthAdapter.readAccessToken(data)
  }

  /** @throws {Error} */
  async signOut(accessToken: string, signal: AbortSignal): Promise<void> {
    const { status } = await this.api.post('/auth/sign-out', undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal,
    })

    if (status !== HttpStatusCode.NoContent) {
      throw new AppError(ErrorSlug.SignOutFailed, status)
    }
  }
}
