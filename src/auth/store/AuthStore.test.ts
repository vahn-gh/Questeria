import { Api } from 'shared/services/AbstractRest'

import NativeAuth from '../native/specs/NativeAuth'
import { AuthStore } from './AuthStore'

jest.mock('shared/components/Toast', () => ({
  Toast: { showInfo: jest.fn() },
}))

jest.mock('../native/specs/NativeAuth', () => ({
  __esModule: true,
  default: {
    loadSession: jest.fn(),
    saveSession: jest.fn(),
    clearSession: jest.fn(),
  },
}))

const accountId = '8d8030ef-52d3-4f13-89a8-850b3276be40'
const sessionToken = 'test-session-token'
const apiOrigin = 'https://example.test'
const record = { accountId, sessionToken, apiOrigin }

describe('AuthStore', () => {
  const previousOrigin = Api.defaults.baseURL
  let store: AuthStore

  beforeEach(() => {
    Api.defaults.baseURL = apiOrigin
    store = new AuthStore()
    jest.mocked(NativeAuth.saveSession).mockResolvedValue(undefined)
    jest.mocked(NativeAuth.clearSession).mockResolvedValue(undefined)
  })

  afterEach(() => {
    jest.resetAllMocks()
    jest.restoreAllMocks()
    Api.defaults.baseURL = previousOrigin
  })

  it('retries opening a session without submitting registration again', async () => {
    const post = jest.spyOn(Api, 'post').mockResolvedValue({
      data: { access_token: sessionToken },
    })
    const get = jest
      .spyOn(Api, 'get')
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } })
      .mockResolvedValue({
        data: {
          account_id: accountId,
          username: 'hunter',
          display_name: 'Hunter',
        },
      })

    await expect(
      store.register({
        username: 'hunter',
        password: 'test-password',
        displayName: 'Hunter',
      })
    ).rejects.toMatchObject({
      message: "Couldn't load your account. Try again.",
    })
    expect(post).toHaveBeenCalledWith('/auth/register', {
      username: 'hunter',
      password: 'test-password',
      display_name: 'Hunter',
    })
    expect(store.session).toBeNull()
    expect(store.canRetryOpenSession).toBe(true)
    expect(NativeAuth.saveSession).not.toHaveBeenCalled()

    await store.retryOpenSession()

    expect(post).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledTimes(2)
    expect(NativeAuth.saveSession).toHaveBeenCalledWith(record)
    expect(store.session).toMatchObject(record)
    expect(store.canRetryOpenSession).toBe(false)
  })

  it('does not activate the session before secure storage succeeds', async () => {
    jest.spyOn(Api, 'get').mockResolvedValue({
      data: { account_id: accountId, username: null, display_name: null },
    })
    jest.mocked(NativeAuth.saveSession).mockRejectedValueOnce(new Error())

    await expect(store.openSession(sessionToken)).rejects.toMatchObject({
      message: "Couldn't save your session. Try again.",
    })
    expect(store.session).toBeNull()
    expect(store.canRetryOpenSession).toBe(true)

    await store.retryOpenSession()

    expect(store.session).toMatchObject(record)
    expect(store.canRetryOpenSession).toBe(false)
  })

  it('does not retry or save an expired session token', async () => {
    jest.spyOn(Api, 'get').mockRejectedValue({
      isAxiosError: true,
      response: { status: 401 },
    })

    await expect(store.openSession(sessionToken)).rejects.toMatchObject({
      message: 'Your sign-in expired. Sign in again.',
    })

    expect(store.session).toBeNull()
    expect(store.canRetryOpenSession).toBe(false)
    expect(NativeAuth.saveSession).not.toHaveBeenCalled()
  })

  it('does not restore a saved session from a different API origin', async () => {
    jest.mocked(NativeAuth.loadSession).mockResolvedValue({
      ...record,
      apiOrigin: 'https://other.example.test',
    })

    await store.restoreSession()

    expect(store.session).toBeNull()
  })

  it('keeps the session on sign-out failure and clears it when the API returns 401', async () => {
    jest.mocked(NativeAuth.loadSession).mockResolvedValue(record)
    const post = jest
      .spyOn(Api, 'post')
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } })
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } })
    await store.restoreSession()
    const signal = store.session?.signal

    await expect(store.signOut()).rejects.toMatchObject({
      message: "Couldn't sign out. Try again.",
    })
    expect(store.session).toMatchObject(record)
    expect(signal?.aborted).toBe(false)
    expect(NativeAuth.clearSession).not.toHaveBeenCalled()

    await store.signOut()

    expect(post).toHaveBeenLastCalledWith('/auth/sign-out', undefined, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    })
    expect(store.session).toBeNull()
    expect(signal?.aborted).toBe(true)
    expect(NativeAuth.clearSession).toHaveBeenCalledTimes(1)
  })
})
