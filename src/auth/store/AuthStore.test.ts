import { ErrorAPI } from 'shared/error/ErrorAPI'
import { Api } from 'shared/services/AbstractRest'

import NativeAuth, { type SessionRecord } from '../native/specs/NativeAuth'
import { AuthStore } from './AuthStore'

jest.mock('../native/specs/NativeAuth', () => ({
  saveSession: jest.fn(),
  loadSession: jest.fn(),
  clearSession: jest.fn(),
}))

jest.mock('shared/error/ErrorAPI', () => ({
  ErrorAPI: { log: jest.fn() },
}))

const nativeAuth = jest.mocked(NativeAuth)
const record: SessionRecord = {
  accountId: '442236e3-1d1b-4bce-b295-f1d2bbedf3bb',
  apiOrigin: 'https://api.example.test',
  sessionToken: 'test-session',
}
const credentials = {
  username: 'test-user',
  password: ' test password ',
}
const profile = {
  data: {
    account_id: record.accountId,
    username: credentials.username,
    display_name: null,
  },
}

const apiError = (status: number) => ({
  isAxiosError: true,
  response: { status },
})

describe('AuthStore', () => {
  let store: AuthStore
  let post: jest.SpyInstance
  let get: jest.SpyInstance
  const originalOrigin = Api.defaults.baseURL

  beforeEach(() => {
    jest.resetAllMocks()
    Api.defaults.baseURL = record.apiOrigin
    post = jest.spyOn(Api, 'post').mockResolvedValue({
      data: { access_token: record.sessionToken },
    })
    get = jest.spyOn(Api, 'get').mockResolvedValue(profile)
    nativeAuth.loadSession.mockResolvedValue(record)
    store = new AuthStore()
  })

  afterEach(() => {
    jest.restoreAllMocks()
    Api.defaults.baseURL = originalOrigin
  })

  it('signs in, fetches the profile and persists the session before activating it', async () => {
    nativeAuth.saveSession.mockImplementation(async () => {
      expect(store.session).toBeNull()
    })

    await store.signIn(credentials)

    expect(post).toHaveBeenCalledWith('/auth/sign-in', credentials)
    expect(get).toHaveBeenCalledWith('/me', {
      headers: { Authorization: 'Bearer test-session' },
      signal: undefined,
    })
    expect(nativeAuth.saveSession).toHaveBeenCalledWith(record)
    expect(store.session).toMatchObject(record)
  })

  it('retries the profile lookup without resending registration or credentials', async () => {
    get.mockRejectedValueOnce(apiError(503))

    await expect(
      store.register({ ...credentials, displayName: 'Quest Keeper' })
    ).rejects.toThrow("Couldn't load your account.")
    expect(store.session).toBeNull()
    expect(store.canRetryOpenSession).toBe(true)

    await store.retryOpenSession()

    expect(post).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledWith('/auth/register', {
      ...credentials,
      display_name: 'Quest Keeper',
    })
    expect(get).toHaveBeenCalledTimes(2)
    expect(store.session).toMatchObject(record)
    expect(store.canRetryOpenSession).toBe(false)
  })

  it('preserves the field on an auth error from the API', async () => {
    post.mockRejectedValueOnce(apiError(409))

    await expect(store.register(credentials)).rejects.toMatchObject({
      name: 'AuthError',
      message: 'This username is already taken.',
      field: 'username',
    })
    expect(nativeAuth.saveSession).not.toHaveBeenCalled()
  })

  it('does not activate an invalid account ID', async () => {
    get.mockResolvedValueOnce({
      data: { ...profile.data, account_id: '../other' },
    })

    await expect(store.signIn(credentials)).rejects.toThrow(
      'The session is invalid.'
    )

    expect(store.session).toBeNull()
    expect(nativeAuth.saveSession).not.toHaveBeenCalled()
  })

  it('does not activate a session when secure storage fails or log the raw error', async () => {
    nativeAuth.saveSession.mockRejectedValueOnce(new Error(record.sessionToken))

    await expect(store.signIn(credentials)).rejects.toThrow(
      "Couldn't save your session."
    )

    expect(store.session).toBeNull()
    expect(store.canRetryOpenSession).toBe(true)
    expect(ErrorAPI.log).toHaveBeenCalledWith(
      "Couldn't save your session. Try again."
    )
  })

  it('restores a saved session without contacting the API', async () => {
    await store.restoreSession()

    expect(store.session).toMatchObject(record)
    expect(get).not.toHaveBeenCalled()
    expect(post).not.toHaveBeenCalled()
  })

  it('does not restore a saved session for a different API origin', async () => {
    nativeAuth.loadSession.mockResolvedValueOnce({
      ...record,
      apiOrigin: 'https://other.example.test',
    })

    await store.restoreSession()

    expect(store.session).toBeNull()
    expect(get).not.toHaveBeenCalled()
  })

  it('does not send credentials when the API origin is unset', async () => {
    Api.defaults.baseURL = undefined

    await expect(store.signIn(credentials)).rejects.toThrow(
      'Sign-in is unavailable'
    )

    expect(post).not.toHaveBeenCalled()
  })

  it('clears storage and aborts session work after successful sign-out', async () => {
    await store.restoreSession()
    const signal = store.session?.signal

    await store.signOut()

    expect(post).toHaveBeenCalledWith('/auth/sign-out', undefined, {
      headers: { Authorization: 'Bearer test-session' },
    })
    expect(nativeAuth.clearSession).toHaveBeenCalledTimes(1)
    expect(signal?.aborted).toBe(true)
    expect(store.session).toBeNull()
  })

  it('clears a session when sign-out says it is already invalid', async () => {
    await store.restoreSession()
    post.mockRejectedValueOnce(apiError(401))

    await store.signOut()

    expect(nativeAuth.clearSession).toHaveBeenCalledTimes(1)
    expect(store.session).toBeNull()
  })

  it('keeps the session active when sign-out fails temporarily', async () => {
    await store.restoreSession()
    post.mockRejectedValueOnce(apiError(503))

    await expect(store.signOut()).rejects.toThrow("Couldn't sign out.")

    expect(store.session).toMatchObject(record)
    expect(nativeAuth.clearSession).not.toHaveBeenCalled()
  })

  it('expires only the session that received a protected 401', async () => {
    await store.restoreSession()
    const oldSession = store.session
    if (oldSession === null) {
      throw new Error('Expected a restored session')
    }

    await store.expireSession(oldSession)
    expect(oldSession.signal.aborted).toBe(true)
    expect(store.session).toBeNull()

    await store.signIn(credentials)
    const currentSession = store.session
    await store.expireSession(oldSession)

    expect(store.session).toBe(currentSession)
    expect(currentSession?.signal.aborted).toBe(false)
    expect(nativeAuth.clearSession).toHaveBeenCalledTimes(1)
  })
})
