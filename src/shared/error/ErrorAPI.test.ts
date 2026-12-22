import { ErrorAPI } from './ErrorAPI'
import { ServerErrorMessage } from './ServerError'

jest.mock('shared/components/Toast', () => ({
  Toast: { showInfo: jest.fn() },
}))

describe('ErrorAPI.parse', () => {
  it.each([
    ['/auth/register', "Couldn't sign in. Try again."],
    ['/auth/sign-in', "Couldn't sign in. Try again."],
    ['/me', "Couldn't load your account. Try again."],
    ['/auth/refresh', "Couldn't renew your session. Try again."],
  ])(
    'uses the request path for %s without exposing server details',
    (url, message) => {
      const parsedError = ErrorAPI.parse({
        isAxiosError: true,
        config: { url, data: 'private request' },
        response: { status: 503, data: { detail: 'private response' } },
      })

      expect(parsedError).toEqual({
        isParsedError: true,
        name: 'Server',
        status: 503,
        message,
      })
    }
  )

  it('prefers a recognized server message over the request fallback', () => {
    const parsedError = ErrorAPI.parse({
      isAxiosError: true,
      config: { url: '/auth/register' },
      response: {
        status: 409,
        data: { detail: ServerErrorMessage.UsernameTaken },
      },
    })

    expect(parsedError.message).toBe(ServerErrorMessage.UsernameTaken)
  })

  it('reports a session save failure without exposing the native message', () => {
    const parsedError = ErrorAPI.parse({
      code: 'SESSION_STORAGE',
      message: 'private native details',
    })

    expect(parsedError.message).toBe("Couldn't save your session. Try again.")
  })
})
