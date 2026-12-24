import { AppError } from 'shared/error/AppError'
import { ErrorSlug } from 'shared/error/ErrorSlug'

import type { AuthRest } from '../services/rest/AuthRest'
import { Session } from './Session'
import {
  type SessionCredentials,
  type SessionInput,
  SessionInputType,
  type SessionTokens,
} from './types'

export class SessionFactory {
  constructor(
    private readonly authRest: AuthRest,
    private readonly save: (
      record: Required<SessionCredentials>
    ) => Promise<void>
  ) {}

  async create(input: SessionInput): Promise<Session> {
    const apiOrigin = this.authRest.apiOrigin

    if (!apiOrigin) {
      throw new AppError(ErrorSlug.SignInUnavailable)
    }

    const { accessToken, refreshToken } = await this.getTokens(input)

    return this.createFromCredentials({ accessToken, refreshToken, apiOrigin })
  }

  createFromCredentials(credentials: SessionCredentials): Session {
    const { apiOrigin, refreshToken } = credentials

    return new Session(credentials, (accountId, accessToken) =>
      this.save({ accountId, accessToken, refreshToken, apiOrigin })
    )
  }

  private async getTokens(input: SessionInput): Promise<SessionTokens> {
    switch (input.type) {
      case SessionInputType.Registration:
        return this.authRest.register(input.registration)
      case SessionInputType.Credentials:
        return this.authRest.signIn(input.credentials)
      case SessionInputType.Tokens:
        return input.tokens
    }
  }
}
