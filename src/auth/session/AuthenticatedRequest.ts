import { container } from 'tsyringe'

import { ErrorAPI } from 'shared/error/ErrorAPI'
import { ErrorSlug } from 'shared/error/ErrorSlug'

import { AuthRest } from '../services/rest/AuthRest'
import type { Session } from './Session'

export class AuthenticatedRequest {
  private authRest = container.resolve(AuthRest)
  private renewal: Promise<void> | null = null

  constructor(private readonly session: Session) {}

  async execute<T>(
    request: (accessToken: string, signal: AbortSignal) => Promise<T>
  ): Promise<T> {
    this.session.checkSession()
    const { accessToken, signal } = this.session

    try {
      return await request(accessToken, signal)
    } catch (error) {
      if (ErrorAPI.parse(error).slug !== ErrorSlug.InvalidAccessToken) {
        throw error
      }
    }

    await this.renewIfNeeded(accessToken)
    this.session.checkSession()

    return request(this.session.accessToken, signal)
  }

  private async renewIfNeeded(rejectedToken: string): Promise<void> {
    this.session.checkSession()

    if (this.session.accessToken !== rejectedToken) {
      return
    }

    if (this.renewal) {
      return this.renewal
    }

    this.renewal = this.refreshAccessToken()

    try {
      await this.renewal
    } finally {
      this.renewal = null
    }
  }

  private async refreshAccessToken(): Promise<void> {
    let accessToken: string

    try {
      accessToken = await this.authRest.refresh(
        this.session.refreshToken,
        this.session.signal
      )
    } catch (error) {
      this.session.checkSession()

      const parsedError = ErrorAPI.parse(error)

      if (parsedError.slug !== ErrorSlug.SessionExpired) {
        throw error
      }

      this.session.expire()

      throw parsedError
    }

    await this.session.updateAccessToken(accessToken)
  }
}
