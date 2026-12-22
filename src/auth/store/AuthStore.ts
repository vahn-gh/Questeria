import { HttpStatusCode, isAxiosError } from 'axios'
import {
  action,
  computed,
  makeObservable,
  observable,
  observableRef,
} from 'mobx'
import { container, singleton } from 'tsyringe'

import { ErrorAPI } from 'shared/error/ErrorAPI'
import { SERVER_ERROR_STATUS } from 'shared/error/ServerError'
import { ERROR_MESSAGES } from 'shared/error/constants'
import { isSessionStorageError } from 'shared/error/isSessionStorageError'

import NativeAuth from '../native/specs/NativeAuth'
import { AuthRest } from '../services/rest/AuthRest'
import type { Session } from '../session/Session'
import { SessionFactory } from '../session/SessionFactory'
import {
  type SessionInput,
  SessionInputType,
  type SessionTokens,
} from '../session/types'
import type {
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../types/Auth'

const canRetrySessionActivation = (error: unknown) => {
  if (!isAxiosError(error)) {
    return isSessionStorageError(error)
  }

  const status = error.response?.status

  return (
    status === undefined ||
    status === HttpStatusCode.TooManyRequests ||
    status >= SERVER_ERROR_STATUS
  )
}

@singleton()
export class AuthStore {
  session: Session | null = null
  private isSessionOperationInProgress = false
  private isSessionCleanupInProgress = false
  private pendingTokens: SessionTokens | null = null
  private authRest = container.resolve(AuthRest)
  private sessionFactory = new SessionFactory(this.authRest, record =>
    NativeAuth.saveSession(record)
  )

  constructor() {
    makeObservable<
      this,
      | 'isSessionOperationInProgress'
      | 'isSessionCleanupInProgress'
      | 'pendingTokens'
      | 'setSessionOperationInProgress'
      | 'setSessionCleanupInProgress'
      | 'setSession'
      | 'setPendingTokens'
    >(this, {
      session: observableRef,
      isSessionOperationInProgress: observable,
      isSessionCleanupInProgress: observable,
      pendingTokens: observableRef,
      canRetryOpenSession: computed,
      isAuthInProgress: computed,
      setSessionOperationInProgress: action,
      setSessionCleanupInProgress: action,
      setSession: action,
      setPendingTokens: action,
    })
  }

  get isAuthInProgress() {
    return this.isSessionOperationInProgress || this.isSessionCleanupInProgress
  }

  get canRetryOpenSession() {
    return this.pendingTokens !== null
  }

  /** @throws {ParsedError} */
  async restoreSession(): Promise<void> {
    if (this.session !== null || this.isAuthInProgress) {
      return
    }

    this.setSessionOperationInProgress(true)

    try {
      const record = await NativeAuth.loadSession()

      if (record !== null && record.apiOrigin === this.authRest.apiOrigin) {
        this.setSession(this.sessionFactory.createFromCredentials(record))
      }
    } catch (error) {
      throw ErrorAPI.parse(error, {
        sessionStorageOperation: 'restore',
      })
    } finally {
      this.setSessionOperationInProgress(false)
    }
  }

  async register(registration: RegisterWithPasswordInput): Promise<void> {
    await this.startSession({
      type: SessionInputType.Registration,
      registration,
    })
  }

  async signIn(credentials: SignInWithPasswordInput): Promise<void> {
    await this.startSession({ type: SessionInputType.Credentials, credentials })
  }

  async openSession(tokens: SessionTokens): Promise<void> {
    await this.startSession({
      type: SessionInputType.Tokens,
      tokens,
    })
  }

  async retryOpenSession(): Promise<void> {
    if (this.pendingTokens !== null) {
      await this.openSession(this.pendingTokens)
    }
  }

  cancelOpenSession() {
    if (!this.isAuthInProgress) {
      this.setPendingTokens(null)
    }
  }

  async requestWithSession<T>(
    request: (accessToken: string, signal: AbortSignal) => Promise<T>
  ): Promise<T> {
    const session = this.session

    if (session === null || session.apiOrigin !== this.authRest.apiOrigin) {
      throw new Error(ERROR_MESSAGES.INACTIVE_SESSION)
    }

    try {
      const result = await session.authenticatedRequest.execute(request)
      session.checkSession()

      return result
    } catch (error) {
      if (session.signal.aborted) {
        await this.clearSession(session)
      }

      throw error
    }
  }

  async signOut(): Promise<void> {
    const session = this.session

    if (session === null || this.isAuthInProgress) {
      return
    }

    this.setSessionOperationInProgress(true)

    try {
      await this.requestWithSession((accessToken, signal) =>
        this.authRest.signOut(accessToken, signal)
      )
      await this.clearSession(session)
    } catch (error) {
      throw ErrorAPI.parse(error, {
        fallbackMessage: "Couldn't sign out. Try again.",
        sessionStorageOperation: this.session ? 'save' : 'clear',
      })
    } finally {
      this.setSessionOperationInProgress(false)
    }
  }

  private async startSession(input: SessionInput): Promise<void> {
    if (this.session !== null || this.isAuthInProgress) {
      return
    }

    this.setSessionOperationInProgress(true)
    let session: Session | undefined

    try {
      this.setPendingTokens(null)
      session = await this.sessionFactory.create(input)
      await session.open()
      this.setSession(session)
    } catch (error) {
      if (session && canRetrySessionActivation(error)) {
        const { accessToken, refreshToken } = session
        this.setPendingTokens({ accessToken, refreshToken })
      }

      throw error
    } finally {
      this.setSessionOperationInProgress(false)
    }
  }

  private setSession(session: Session | null) {
    this.session = session
  }

  private setPendingTokens(tokens: SessionTokens | null) {
    this.pendingTokens = tokens
  }

  private async clearSession(session: Session): Promise<void> {
    if (this.session !== session) {
      return
    }

    this.setSessionCleanupInProgress(true)
    this.setSession(null)
    session.expire()

    try {
      await NativeAuth.clearSession()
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
