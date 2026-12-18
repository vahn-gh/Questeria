import { HttpStatusCode } from 'axios'
import {
  action,
  computed,
  makeObservable,
  observable,
  observableRef,
} from 'mobx'
import { container, singleton } from 'tsyringe'

import { ErrorAPI } from 'shared/error/ErrorAPI'

import NativeAuth, { type SessionRecord } from '../native/specs/NativeAuth'
import {
  createAuthError,
  describeAuthError,
  getAuthStatus,
} from '../services/rest/AuthError'
import { AuthRest } from '../services/rest/AuthRest'
import { ProfileRest } from '../services/rest/ProfileRest'
import type {
  ActiveAccountSession,
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../types/Auth'

const ACCOUNT_ID_PATTERN =
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

@singleton()
export class AuthStore {
  session: ActiveAccountSession | null = null
  canRetryOpenSession = false
  private isWorking = false
  private isClearing = false
  private sessionAbort: AbortController | null = null
  private pendingSessionToken: string | null = null
  private authRest = container.resolve(AuthRest)
  private profileRest = container.resolve(ProfileRest)

  constructor() {
    makeObservable<
      this,
      | 'isWorking'
      | 'isClearing'
      | 'setWorking'
      | 'setClearing'
      | 'activateSession'
      | 'deactivateSession'
      | 'setPendingSessionToken'
    >(this, {
      session: observableRef,
      canRetryOpenSession: observable,
      isWorking: observable,
      isClearing: observable,
      isBusy: computed,
      setWorking: action,
      setClearing: action,
      activateSession: action,
      deactivateSession: action,
      setPendingSessionToken: action,
    })
  }

  get isBusy() {
    return this.isWorking || this.isClearing
  }

  /** @throws {Error} */
  async restoreSession(): Promise<void> {
    if (this.session !== null) {
      return
    }

    await this.runAuthOperation(async () => {
      const record = await NativeAuth.loadSession()
      if (record !== null && record.apiOrigin === this.authRest.apiOrigin) {
        this.validateSessionRecord(record)
        this.activateSession(record)
      }
    }, "Couldn't restore the saved session. Try again.")
  }

  /** @throws {Error} */
  async register(registration: RegisterWithPasswordInput): Promise<void> {
    await this.startSession(() => this.authRest.register(registration))
  }

  /** @throws {Error} */
  async signIn(credentials: SignInWithPasswordInput): Promise<void> {
    await this.startSession(() => this.authRest.signIn(credentials))
  }

  /** @throws {Error} */
  async openSession(sessionToken: string): Promise<void> {
    await this.startSession(() => sessionToken)
  }

  /** @throws {Error} */
  async retryOpenSession(): Promise<void> {
    if (this.pendingSessionToken !== null) {
      await this.openSession(this.pendingSessionToken)
    }
  }

  cancelOpenSession() {
    if (!this.isBusy) {
      this.setPendingSessionToken(null)
    }
  }

  /** @throws {Error} */
  async signOut(): Promise<void> {
    const session = this.session
    if (session === null) {
      return
    }

    await this.runAuthOperation(async () => {
      try {
        await this.authRest.signOut(session.sessionToken)
      } catch (error) {
        const status = getAuthStatus(error)
        if (status !== HttpStatusCode.Unauthorized) {
          throw error
        }

        ErrorAPI.log('The session was already inactive.')
      }

      await this.clearSession(session)
    }, "Couldn't sign out. Try again.")
  }

  /** @throws {Error} */
  async expireSession(session: ActiveAccountSession): Promise<void> {
    try {
      await this.clearSession(session)
    } catch (error) {
      throw this.reportError(
        error,
        "Couldn't clear the saved session. Try again."
      )
    }
  }

  private async startSession(
    requestSessionToken: () => Promise<string> | string
  ): Promise<void> {
    if (this.session !== null) {
      return
    }

    await this.runAuthOperation(async () => {
      const apiOrigin = this.authRest.apiOrigin
      if (!apiOrigin) {
        throw createAuthError({
          message: 'Sign-in is unavailable in this build.',
        })
      }

      this.setPendingSessionToken(null)
      const sessionToken = await requestSessionToken()
      await this.loadAndSaveSession(sessionToken, apiOrigin)
    }, "Couldn't sign in. Try again.")
  }

  private async loadAndSaveSession(
    sessionToken: string,
    apiOrigin: string
  ): Promise<void> {
    if (typeof sessionToken !== 'string' || sessionToken.length === 0) {
      throw createAuthError({
        message: 'The sign-in response was invalid. Try again.',
      })
    }

    let accountId: string
    try {
      ;({ accountId } = await this.profileRest.getAccountProfile(sessionToken))
    } catch (error) {
      const status = getAuthStatus(error)
      if (status === HttpStatusCode.Unauthorized) {
        throw createAuthError({
          message: 'Your sign-in expired. Sign in again.',
        })
      }

      if (
        status === undefined ||
        status === HttpStatusCode.TooManyRequests ||
        status >= 500
      ) {
        this.setPendingSessionToken(sessionToken)
      }

      throw createAuthError({
        message: "Couldn't load your account. Try again.",
      })
    }

    const record = {
      accountId,
      sessionToken,
      apiOrigin,
    }
    this.validateSessionRecord(record)

    try {
      await NativeAuth.saveSession(record)
    } catch {
      this.setPendingSessionToken(sessionToken)
      throw createAuthError({
        message: "Couldn't save your session. Try again.",
      })
    }

    this.activateSession(record)
  }

  private validateSessionRecord({ accountId, sessionToken }: SessionRecord) {
    const validAccountId =
      typeof accountId === 'string' && ACCOUNT_ID_PATTERN.test(accountId)
    if (!validAccountId || typeof sessionToken !== 'string' || !sessionToken) {
      throw createAuthError({
        message: 'The session is invalid. Sign in again.',
      })
    }
  }

  private activateSession(record: SessionRecord) {
    this.sessionAbort = new AbortController()
    this.session = { ...record, signal: this.sessionAbort.signal }
  }

  private deactivateSession() {
    const controller = this.sessionAbort
    this.sessionAbort = null
    this.session = null
    controller?.abort()
  }

  private setPendingSessionToken(token: string | null) {
    this.pendingSessionToken = token
    this.canRetryOpenSession = token !== null
  }

  private async clearSession(session: ActiveAccountSession): Promise<void> {
    if (this.session !== session) {
      return
    }

    this.setClearing(true)
    this.deactivateSession()

    try {
      await NativeAuth.clearSession()
    } finally {
      this.setClearing(false)
    }
  }

  private async runAuthOperation(
    operation: () => Promise<void>,
    fallback: string
  ): Promise<void> {
    if (this.isBusy) {
      return
    }

    this.setWorking(true)
    try {
      await operation()
    } catch (error) {
      throw this.reportError(error, fallback)
    } finally {
      this.setWorking(false)
    }
  }

  private reportError(error: unknown, fallback: string) {
    const authError = describeAuthError(error, fallback)
    ErrorAPI.log(authError.message)

    return createAuthError(authError)
  }

  private setWorking(isWorking: boolean) {
    this.isWorking = isWorking
  }

  private setClearing(isClearing: boolean) {
    this.isClearing = isClearing
  }
}

export const useAuthStore = () => container.resolve(AuthStore)
