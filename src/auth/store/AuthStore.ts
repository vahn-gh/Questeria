import {
  action,
  computed,
  makeObservable,
  observable,
  observableRef,
} from 'mobx'
import { container, singleton } from 'tsyringe'

import { ErrorAPI } from 'shared/error/ErrorAPI'

import type { SessionRecord } from '../native/specs/NativeAuth'
import {
  AuthSessionService,
  SessionError,
} from '../services/AuthSessionService'
import { AuthRest } from '../services/rest/AuthRest'
import type {
  ActiveAccountSession,
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../types/Auth'
import {
  AuthSessionFactory,
  type SessionInput,
  SessionInputType,
} from '../utils/AuthSessionFactory'

@singleton()
export class AuthStore {
  session: ActiveAccountSession | null = null
  private isSessionOperationInProgress = false
  private isSessionCleanupInProgress = false
  private sessionAbort: AbortController | null = null
  private pendingSessionToken: string | null = null
  private authRest = container.resolve(AuthRest)
  private authSessionService = container.resolve(AuthSessionService)

  constructor() {
    makeObservable<
      this,
      | 'isSessionOperationInProgress'
      | 'isSessionCleanupInProgress'
      | 'pendingSessionToken'
      | 'setSessionOperationInProgress'
      | 'setSessionCleanupInProgress'
      | 'activateSession'
      | 'deactivateSession'
      | 'setPendingSessionToken'
    >(this, {
      session: observableRef,
      isSessionOperationInProgress: observable,
      isSessionCleanupInProgress: observable,
      pendingSessionToken: observable,
      canRetryOpenSession: computed,
      isAuthInProgress: computed,
      setSessionOperationInProgress: action,
      setSessionCleanupInProgress: action,
      activateSession: action,
      deactivateSession: action,
      setPendingSessionToken: action,
    })
  }

  get isAuthInProgress() {
    return this.isSessionOperationInProgress || this.isSessionCleanupInProgress
  }

  get canRetryOpenSession() {
    return this.pendingSessionToken !== null
  }

  /**
   * TODO: If this method is used, let errors propagate to the caller instead of parsing them in the store.
   * @throws {ParsedError}
   */
  async restoreSession(): Promise<void> {
    if (this.session !== null || this.isAuthInProgress) {
      return
    }

    this.setSessionOperationInProgress(true)

    try {
      const record = await this.authSessionService.restoreSession()

      if (record !== null) {
        this.activateSession(record)
      }
    } catch (error) {
      throw ErrorAPI.parse(error, {
        fallbackMessage:
          error instanceof SessionError
            ? error.message
            : "Couldn't restore the saved session. Try again.",
      })
    } finally {
      this.setSessionOperationInProgress(false)
    }
  }

  /** @throws {ParsedError} */
  async register(registration: RegisterWithPasswordInput): Promise<void> {
    await this.startSession({
      type: SessionInputType.Registration,
      registration,
    })
  }

  /** @throws {ParsedError} */
  async signIn(credentials: SignInWithPasswordInput): Promise<void> {
    await this.startSession({ type: SessionInputType.Credentials, credentials })
  }

  /** @throws {ParsedError} */
  async openSession(sessionToken: string): Promise<void> {
    await this.startSession({
      type: SessionInputType.SessionToken,
      sessionToken,
    })
  }

  /** @throws {ParsedError} */
  async retryOpenSession(): Promise<void> {
    if (this.pendingSessionToken !== null) {
      await this.openSession(this.pendingSessionToken)
    }
  }

  cancelOpenSession() {
    if (!this.isAuthInProgress) {
      this.setPendingSessionToken(null)
    }
  }

  /**
   * TODO: If this method is used, let errors propagate to the caller instead of parsing them in the store.
   * @throws {ParsedError}
   */
  async signOut(): Promise<void> {
    const session = this.session
    if (session === null || this.isAuthInProgress) {
      return
    }

    this.setSessionOperationInProgress(true)
    try {
      await this.authSessionService.revokeSession(session.sessionToken)
      await this.clearSession(session)
    } catch (error) {
      throw ErrorAPI.parse(error, {
        fallbackMessage: "Couldn't sign out. Try again.",
      })
    } finally {
      this.setSessionOperationInProgress(false)
    }
  }

  /**
   * TODO: If this method is used, let errors propagate to the caller instead of parsing them in the store.
   * @throws {ParsedError}
   */
  async expireSession(session: ActiveAccountSession): Promise<void> {
    try {
      await this.clearSession(session)
    } catch (error) {
      throw ErrorAPI.parse(error, {
        fallbackMessage: "Couldn't clear the saved session. Try again.",
      })
    }
  }

  // TODO: Let errors propagate to the caller instead of parsing them in the store.
  private async startSession(input: SessionInput): Promise<void> {
    if (this.session !== null || this.isAuthInProgress) {
      return
    }

    this.setSessionOperationInProgress(true)

    try {
      const apiOrigin = this.authRest.apiOrigin

      if (!apiOrigin) {
        throw new SessionError('Sign-in is unavailable in this build.')
      }

      this.setPendingSessionToken(null)

      const sessionToken = await new AuthSessionFactory(
        input,
        this.authRest
      ).create()

      try {
        const record = await this.authSessionService.saveSession(
          sessionToken,
          apiOrigin
        )

        this.activateSession(record)
      } catch (error) {
        if (error instanceof SessionError && error.canRetry) {
          this.setPendingSessionToken(sessionToken)
        }

        throw error
      }
    } catch (error) {
      throw ErrorAPI.parse(error, {
        fallbackMessage:
          error instanceof SessionError
            ? error.message
            : "Couldn't sign in. Try again.",
      })
    } finally {
      this.setSessionOperationInProgress(false)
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
  }

  private async clearSession(session: ActiveAccountSession): Promise<void> {
    if (this.session !== session) {
      return
    }

    this.setSessionCleanupInProgress(true)
    this.deactivateSession()

    try {
      await this.authSessionService.clearSession()
    } finally {
      this.setSessionCleanupInProgress(false)
    }
  }

  private setSessionOperationInProgress(inProgress: boolean) {
    this.isSessionOperationInProgress = inProgress
  }

  private setSessionCleanupInProgress(inProgress: boolean) {
    this.isSessionCleanupInProgress = inProgress
  }
}

export const useAuthStore = () => container.resolve(AuthStore)
