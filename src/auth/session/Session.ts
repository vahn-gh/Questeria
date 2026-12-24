import { type IObservableValue, observable, runInAction } from 'mobx'
import { container } from 'tsyringe'

import { AppError } from 'shared/error/AppError'
import { ErrorSlug } from 'shared/error/ErrorSlug'

import { ProfileRest } from '../services/rest/ProfileRest'
import { AuthenticatedRequest } from './AuthenticatedRequest'
import { SessionValidator } from './SessionValidator'
import type { SessionCredentials } from './types'

export class Session {
  private readonly controller = new AbortController()
  private readonly currentAccessToken: IObservableValue<string>
  private savedAccountId?: string

  readonly authenticatedRequest = new AuthenticatedRequest(this)
  readonly refreshToken: string
  readonly apiOrigin: string

  constructor(
    tokens: SessionCredentials,
    private readonly save: (
      accountId: string,
      accessToken: string
    ) => Promise<void>
  ) {
    SessionValidator.validateTokens(tokens)
    this.currentAccessToken = observable.box(tokens.accessToken)
    this.refreshToken = tokens.refreshToken
    this.apiOrigin = tokens.apiOrigin
    this.savedAccountId = tokens.accountId
  }

  get accountId() {
    return this.savedAccountId
  }

  get accessToken() {
    return this.currentAccessToken.get()
  }

  get signal() {
    return this.controller.signal
  }

  async open(): Promise<void> {
    const profileRest = container.resolve(ProfileRest)
    const { accountId } = await this.authenticatedRequest.execute(
      (accessToken, signal) =>
        profileRest.getAccountProfile(accessToken, signal)
    )
    await this.save(accountId, this.accessToken)
    this.savedAccountId = accountId
  }

  async updateAccessToken(accessToken: string): Promise<void> {
    this.checkSession()
    SessionValidator.validateTokens({
      accessToken,
      refreshToken: this.refreshToken,
    })

    // During /me the account is not known yet. open() saves the pair afterwards.
    if (this.savedAccountId !== undefined) {
      await this.save(this.savedAccountId, accessToken)
      this.checkSession()
    }

    runInAction(() => this.currentAccessToken.set(accessToken))
  }

  expire() {
    this.controller.abort()
  }

  checkSession() {
    if (this.signal.aborted) {
      throw new AppError(ErrorSlug.InactiveSession)
    }
  }
}
