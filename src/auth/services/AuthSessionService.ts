import { HttpStatusCode } from 'axios'
import { container, singleton } from 'tsyringe'

import { ErrorAPI } from 'shared/error/ErrorAPI'
import { SERVER_ERROR_STATUS } from 'shared/error/ServerError'

import NativeAuth, { type SessionRecord } from '../native/specs/NativeAuth'
import { AuthRest } from './rest/AuthRest'
import { ProfileRest } from './rest/ProfileRest'

const ACCOUNT_ID_PATTERN =
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

export class SessionError extends Error {
  constructor(
    message: string,
    readonly canRetry = false
  ) {
    super(message)
  }
}

@singleton()
export class AuthSessionService {
  private authRest = container.resolve(AuthRest)
  private profileRest = container.resolve(ProfileRest)

  async restoreSession(): Promise<SessionRecord | null> {
    const record = await NativeAuth.loadSession()

    if (record === null || record.apiOrigin !== this.authRest.apiOrigin) {
      return null
    }

    this.validateSessionRecord(record)

    return record
  }

  async saveSession(
    sessionToken: string,
    apiOrigin: string
  ): Promise<SessionRecord> {
    if (typeof sessionToken !== 'string' || !sessionToken) {
      throw new SessionError('The sign-in response was invalid. Try again.')
    }

    const accountId = await this.loadAccountId(sessionToken)
    const record = { accountId, sessionToken, apiOrigin }
    this.validateSessionRecord(record)

    try {
      await NativeAuth.saveSession(record)
    } catch {
      throw new SessionError("Couldn't save your session. Try again.", true)
    }

    return record
  }

  async revokeSession(sessionToken: string): Promise<void> {
    try {
      await this.authRest.signOut(sessionToken)
    } catch (error) {
      if (ErrorAPI.parse(error).status !== HttpStatusCode.Unauthorized) {
        throw error
      }
    }
  }

  clearSession(): Promise<void> {
    return NativeAuth.clearSession()
  }

  private async loadAccountId(sessionToken: string): Promise<string> {
    try {
      const { accountId } =
        await this.profileRest.getAccountProfile(sessionToken)
      return accountId
    } catch (error) {
      const { status } = ErrorAPI.parse(error)
      if (status === HttpStatusCode.Unauthorized) {
        throw new SessionError('Your sign-in expired. Sign in again.')
      }

      const canRetry =
        status === undefined ||
        status === HttpStatusCode.TooManyRequests ||
        status >= SERVER_ERROR_STATUS

      throw new SessionError("Couldn't load your account. Try again.", canRetry)
    }
  }

  private validateSessionRecord({ accountId, sessionToken }: SessionRecord) {
    if (
      typeof accountId !== 'string' ||
      !ACCOUNT_ID_PATTERN.test(accountId) ||
      typeof sessionToken !== 'string' ||
      !sessionToken
    ) {
      throw new SessionError('The session is invalid. Sign in again.')
    }
  }
}
