import { ErrorSlug } from 'shared/error/ErrorSlug'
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
const accessToken = 'test-access-token'
const refreshToken = 'test-refresh-token'
const tokens = { accessToken, refreshToken }
const apiOrigin = 'https://example.test'
const record = { accountId, ...tokens, apiOrigin }
const invalidAccessToken = {
  isAxiosError: true,
  response: { status: 401, data: { slug: 'invalid_access_token' } },
}
const sessionExpired = {
  isAxiosError: true,
  response: { status: 401, data: { slug: 'session_expired' } },
}
const unavailable = { isAxiosError: true, response: { status: 503 } }
const storageFailure = Object.assign(new Error('Could not save the session.'), {
  code: 'session_save_failed',
})
const renewed = { data: { access_token: 'renewed' } }

describe('AuthStore', () => {
  const previousOrigin = Api.defaults.baseURL
  let store: AuthStore

  async function restoreSession() {
    jest.mocked(NativeAuth.loadSession).mockResolvedValue(record)
    await store.restoreSession()

    if (!store.session) {
      throw new Error('Expected the saved session to be restored')
    }

    return store.session
  }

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
      data: { access_token: accessToken, refresh_token: refreshToken },
    })
    const get = jest
      .spyOn(Api, 'get')
      .mockRejectedValueOnce(unavailable)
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
    ).rejects.toBe(unavailable)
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
    jest.mocked(NativeAuth.saveSession).mockRejectedValueOnce(storageFailure)

    await expect(store.openSession(tokens)).rejects.toBe(storageFailure)
    expect(store.session).toBeNull()
    expect(store.canRetryOpenSession).toBe(true)

    await store.retryOpenSession()

    expect(store.session).toMatchObject(record)
    expect(store.canRetryOpenSession).toBe(false)
  })

  it('keeps the renewed pair when the profile lookup needs a later retry', async () => {
    const post = jest.spyOn(Api, 'post').mockResolvedValue(renewed)
    const get = jest
      .spyOn(Api, 'get')
      .mockRejectedValueOnce(invalidAccessToken)
      .mockRejectedValueOnce(unavailable)
      .mockResolvedValue({ data: { account_id: accountId } })

    await expect(store.openSession(tokens)).rejects.toBe(unavailable)
    expect(store.canRetryOpenSession).toBe(true)
    expect(NativeAuth.saveSession).not.toHaveBeenCalled()

    await store.retryOpenSession()

    expect(post).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenLastCalledWith(
      '/me',
      expect.objectContaining({
        headers: { Authorization: 'Bearer renewed' },
      })
    )
    expect(store.session).toMatchObject({ ...record, accessToken: 'renewed' })
  })

  it('does not offer a retry for an invalid token pair', async () => {
    const get = jest.spyOn(Api, 'get')

    await expect(
      store.openSession({ accessToken, refreshToken: '' })
    ).rejects.toMatchObject({ slug: ErrorSlug.InvalidSignInResponse })

    expect(get).not.toHaveBeenCalled()
    expect(store.canRetryOpenSession).toBe(false)
  })

  it('does not retry or save a session after rejected renewal', async () => {
    jest.spyOn(Api, 'get').mockRejectedValue(invalidAccessToken)
    jest.spyOn(Api, 'post').mockRejectedValue(sessionExpired)

    await expect(store.openSession(tokens)).rejects.toMatchObject({
      slug: ErrorSlug.SessionExpired,
      status: 401,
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

  it('does not send a protected request without an active session', async () => {
    const request = jest.fn()

    await expect(store.requestWithSession(request)).rejects.toMatchObject({
      slug: ErrorSlug.InactiveSession,
    })
    expect(request).not.toHaveBeenCalled()
  })

  it.each([undefined, 'invalid_credentials', 'session_expired'])(
    'does not renew for a protected request returning 401 with slug %s',
    async slug => {
      const session = await restoreSession()
      const post = jest.spyOn(Api, 'post')
      const failure = {
        isAxiosError: true,
        response: { status: 401, data: { slug } },
      }

      await expect(
        store.requestWithSession(jest.fn().mockRejectedValue(failure))
      ).rejects.toBe(failure)

      expect(post).not.toHaveBeenCalled()
      expect(store.session).toBe(session)
      expect(session.signal.aborted).toBe(false)
    }
  )

  it('shares one renewal and waits for persistence before retrying', async () => {
    const post = jest.spyOn(Api, 'post').mockResolvedValue(renewed)
    const session = await restoreSession()
    const saving = Promise.withResolvers<void>()
    const saved = Promise.withResolvers<void>()
    jest.mocked(NativeAuth.saveSession).mockImplementationOnce(() => {
      saving.resolve()

      return saved.promise
    })
    const request = jest
      .fn()
      .mockRejectedValueOnce(invalidAccessToken)
      .mockRejectedValueOnce(invalidAccessToken)
      .mockResolvedValue('ok')

    const first = store.requestWithSession(request)
    const second = store.requestWithSession(request)
    await saving.promise

    expect(post).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledWith(
      '/auth/refresh',
      { refresh_token: refreshToken },
      { signal: session.signal }
    )
    expect(NativeAuth.saveSession).toHaveBeenCalledWith({
      ...record,
      accessToken: 'renewed',
    })
    expect(store.session).toBe(session)
    expect(request).toHaveBeenCalledTimes(2)
    saved.resolve()

    await expect(Promise.all([first, second])).resolves.toEqual(['ok', 'ok'])
    expect(request.mock.calls).toEqual([
      [accessToken, session.signal],
      [accessToken, session.signal],
      ['renewed', session.signal],
      ['renewed', session.signal],
    ])
    expect(store.session).toBe(session)
    expect(session.accessToken).toBe('renewed')
    expect(session.signal.aborted).toBe(false)
  })

  it('uses the saved token for a late 401 without renewing again', async () => {
    const session = await restoreSession()
    const post = jest.spyOn(Api, 'post').mockResolvedValue(renewed)
    const late = Promise.withResolvers<string>()
    const request = jest
      .fn()
      .mockReturnValueOnce(late.promise)
      .mockRejectedValueOnce(invalidAccessToken)
      .mockResolvedValue('ok')
    const first = store.requestWithSession(request)

    await store.requestWithSession(request)
    late.reject(invalidAccessToken)
    await expect(first).resolves.toBe('ok')

    expect(request).toHaveBeenLastCalledWith('renewed', session.signal)
    expect(post).toHaveBeenCalledTimes(1)
  })

  it.each([undefined, 401, 429, 503])(
    'keeps the session after a renewal error without a slug (%s)',
    async status => {
      const session = await restoreSession()
      const failure = {
        isAxiosError: true,
        response: status ? { status } : undefined,
      }
      const post = jest
        .spyOn(Api, 'post')
        .mockRejectedValueOnce(failure)
        .mockResolvedValue(renewed)
      const request = jest
        .fn()
        .mockRejectedValueOnce(invalidAccessToken)
        .mockRejectedValueOnce(invalidAccessToken)
        .mockResolvedValue('ok')

      await expect(store.requestWithSession(request)).rejects.toBe(failure)
      expect(store.session).toBe(session)
      expect(session.signal.aborted).toBe(false)
      expect(NativeAuth.clearSession).not.toHaveBeenCalled()
      await expect(store.requestWithSession(request)).resolves.toBe('ok')
      expect(post).toHaveBeenCalledTimes(2)
    }
  )

  it('rejects a malformed renewal before saving or retrying', async () => {
    const session = await restoreSession()
    jest.spyOn(Api, 'post').mockResolvedValue({ data: { access_token: '' } })
    const request = jest.fn().mockRejectedValue(invalidAccessToken)

    await expect(store.requestWithSession(request)).rejects.toMatchObject({
      slug: ErrorSlug.InvalidSignInResponse,
    })
    expect(request).toHaveBeenCalledTimes(1)
    expect(NativeAuth.saveSession).not.toHaveBeenCalled()
    expect(store.session).toBe(session)
  })

  it('does not activate or use a token that failed to save', async () => {
    const session = await restoreSession()
    jest.spyOn(Api, 'post').mockResolvedValue(renewed)
    jest.mocked(NativeAuth.saveSession).mockRejectedValueOnce(storageFailure)
    const request = jest.fn().mockRejectedValue(invalidAccessToken)

    await expect(store.requestWithSession(request)).rejects.toBe(storageFailure)
    expect(request).toHaveBeenCalledTimes(1)
    expect(store.session).toBe(session)
    expect(session.accessToken).toBe(accessToken)
    expect(session.signal.aborted).toBe(false)
  })

  it('clears the same session when renewed sign-out returns 204', async () => {
    const session = await restoreSession()
    const post = jest
      .spyOn(Api, 'post')
      .mockRejectedValueOnce(invalidAccessToken)
      .mockResolvedValueOnce(renewed)
      .mockResolvedValueOnce({ status: 204 })

    await store.signOut()

    expect(post).toHaveBeenLastCalledWith('/auth/sign-out', undefined, {
      headers: { Authorization: 'Bearer renewed' },
      signal: session.signal,
    })
    expect(store.session).toBeNull()
    expect(session.signal.aborted).toBe(true)
    expect(NativeAuth.clearSession).toHaveBeenCalledTimes(1)
  })

  it('reports a storage failure after revocation without exposing the native error', async () => {
    await restoreSession()
    jest.spyOn(Api, 'post').mockResolvedValue({ status: 204 })
    jest.mocked(NativeAuth.clearSession).mockRejectedValueOnce({
      code: 'session_clear_failed',
      message: 'private native details',
    })

    await expect(store.signOut()).rejects.toEqual({
      slug: ErrorSlug.SessionClearFailed,
      message: "Couldn't clear the saved session. Try again.",
    })
    expect(store.session).toBeNull()
  })

  it('does not confirm sign-out on a second 401, server failure or unexpected success', async () => {
    const session = await restoreSession()
    const post = jest
      .spyOn(Api, 'post')
      .mockRejectedValueOnce(invalidAccessToken)
      .mockResolvedValueOnce(renewed)
      .mockRejectedValueOnce(invalidAccessToken)
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } })
      .mockResolvedValueOnce({ status: 200 })

    await expect(store.signOut()).rejects.toMatchObject({ status: 401 })
    expect(post).toHaveBeenCalledTimes(3)
    await expect(store.signOut()).rejects.toMatchObject({ status: 503 })
    await expect(store.signOut()).rejects.toMatchObject({
      slug: ErrorSlug.SignOutFailed,
      status: 200,
      message: "Couldn't sign out. Try again.",
    })
    expect(store.session?.accessToken).toBe('renewed')
    expect(session.signal.aborted).toBe(false)
    expect(NativeAuth.clearSession).not.toHaveBeenCalled()
  })

  it('reports expiration instead of confirming sign-out when refresh is rejected', async () => {
    const session = await restoreSession()
    const post = jest
      .spyOn(Api, 'post')
      .mockRejectedValueOnce(invalidAccessToken)
      .mockRejectedValueOnce(sessionExpired)

    await expect(store.signOut()).rejects.toMatchObject({
      slug: ErrorSlug.SessionExpired,
      status: 401,
      message: 'Your sign-in expired. Sign in again.',
    })

    expect(post).toHaveBeenCalledTimes(2)
    expect(store.session).toBeNull()
    expect(session.signal.aborted).toBe(true)
    expect(NativeAuth.clearSession).toHaveBeenCalledTimes(1)
  })

  it('does not retry a stale request under a later sign-in', async () => {
    await restoreSession()
    const post = jest.spyOn(Api, 'post').mockResolvedValue({ status: 204 })
    const late = Promise.withResolvers<string>()
    const request = jest.fn().mockReturnValue(late.promise)
    const result = store.requestWithSession(request)

    await store.signOut()
    const next = await restoreSession()
    late.reject(invalidAccessToken)

    await expect(result).rejects.toMatchObject({
      slug: ErrorSlug.InactiveSession,
    })
    expect(store.session).toBe(next)
    expect(request).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledTimes(1)
  })

  it.each(['success', 'rejection'])(
    'ignores a late refresh %s after signing in again',
    async outcome => {
      await restoreSession()
      const refreshing = Promise.withResolvers<void>()
      const late = Promise.withResolvers<typeof renewed>()
      jest
        .spyOn(Api, 'post')
        .mockImplementationOnce(() => {
          refreshing.resolve()

          return late.promise
        })
        .mockResolvedValue({ status: 204 })
      const request = jest.fn().mockRejectedValue(invalidAccessToken)
      const result = store.requestWithSession(request)
      await refreshing.promise

      await store.signOut()
      const next = await restoreSession()

      if (outcome === 'success') {
        late.resolve(renewed)
      } else {
        late.reject(sessionExpired)
      }

      await expect(result).rejects.toMatchObject({
        slug: ErrorSlug.InactiveSession,
      })
      expect(store.session).toBe(next)
      expect(next.signal.aborted).toBe(false)
      expect(request).toHaveBeenCalledTimes(1)
      expect(NativeAuth.saveSession).not.toHaveBeenCalled()
      expect(NativeAuth.clearSession).toHaveBeenCalledTimes(1)
    }
  )
})
