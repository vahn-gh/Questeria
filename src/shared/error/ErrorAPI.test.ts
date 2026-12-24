import { AxiosError } from 'axios'

import { Toast } from 'shared/components/Toast'

import { AppError } from './AppError'
import { ERROR_MESSAGES } from './constants'
import { ErrorAPI } from './ErrorAPI'
import { ErrorSlug } from './ErrorSlug'

jest.mock('shared/components/Toast', () => ({
  Toast: { showInfo: jest.fn() },
}))

describe('ErrorAPI.parse', () => {
  it.each(['invalid_credentials', 'invalid_access_token', 'session_expired'])(
    'preserves the server slug %s on a 401',
    slug => {
      const parsed = ErrorAPI.parse({
        isAxiosError: true,
        response: { status: 401, data: { slug } },
      })

      expect(parsed).toMatchObject({ slug, status: 401 })
      expect(ErrorAPI.parse(parsed)).toEqual(parsed)
    }
  )

  it('distinguishes an expired sync token from a bare 410', () => {
    const expired = ErrorAPI.parse({
      isAxiosError: true,
      response: { status: 410, data: { slug: 'sync_token_expired' } },
    })
    const unknown = ErrorAPI.parse({
      isAxiosError: true,
      response: { status: 410 },
    })

    expect(expired.slug).toBe(ErrorSlug.SyncTokenExpired)
    expect(unknown).toMatchObject({ slug: ErrorSlug.Unknown, status: 410 })
  })

  it.each([
    undefined,
    null,
    42,
    ['username_taken'],
    'new_error',
    '__proto__',
    'constructor',
  ])('ignores missing, malformed, or unrecognized server slugs (%p)', slug => {
    const parsed = ErrorAPI.parse({
      isAxiosError: true,
      config: { url: '/auth/register' },
      response: {
        status: 422,
        data: { slug, detail: 'Username is already taken' },
      },
    })

    expect(parsed).toEqual({
      slug: ErrorSlug.Unknown,
      status: 422,
      message: ERROR_MESSAGES[ErrorSlug.Unknown],
    })
  })

  it.each([
    [AxiosError.ECONNABORTED, ErrorSlug.Timeout],
    [AxiosError.ETIMEDOUT, ErrorSlug.Timeout],
    [AxiosError.ERR_NETWORK, ErrorSlug.Network],
  ])('recognizes a transport failure (%s)', (code, slug) => {
    expect(ErrorAPI.parse(new AxiosError('private', code)).slug).toBe(slug)
  })

  it.each([
    ['session_save_failed', "Couldn't save your session. Try again."],
    [
      'session_restore_failed',
      "Couldn't restore the saved session. Try again.",
    ],
    ['session_clear_failed', "Couldn't clear the saved session. Try again."],
  ])('reads the native rejection code %s', (code, message) => {
    expect(ErrorAPI.parse({ code, message: 'private native details' })).toEqual(
      {
        slug: code,
        message,
      }
    )
  })

  it('recognizes app errors by slug rather than message', () => {
    const error = new AppError(ErrorSlug.InactiveSession)

    const parsed = ErrorAPI.parse(error)

    expect(parsed).toEqual({
      slug: ErrorSlug.InactiveSession,
      message: 'This session is no longer active.',
    })
    expect(ErrorAPI.parse(new Error(parsed.message)).slug).toBe(
      ErrorSlug.Unknown
    )
  })
})

describe('ErrorAPI.show and ErrorAPI.log', () => {
  afterEach(() => {
    jest.restoreAllMocks()
    jest.clearAllMocks()
  })

  it('only shows and logs dictionary messages', () => {
    const error = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined)

    ErrorAPI.show({
      isAxiosError: true,
      config: { data: 'private request' },
      response: {
        status: 409,
        data: { slug: 'username_taken', message: 'private response' },
      },
    })
    ErrorAPI.log('private string')
    ErrorAPI.log({ slug: 'username_taken', message: 'private message' })

    expect(Toast.showInfo).toHaveBeenCalledWith('Username is already taken.')
    expect(error.mock.calls).toEqual([['Username is already taken.']])
    expect(warn.mock.calls).toEqual([
      [ERROR_MESSAGES[ErrorSlug.Unknown]],
      ['Username is already taken.'],
    ])
  })
})
