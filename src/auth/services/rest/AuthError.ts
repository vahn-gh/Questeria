import { HttpStatusCode, isAxiosError } from 'axios'

type CredentialsFormField = 'username' | 'password' | 'displayName'

export class AuthError extends Error {
  constructor(
    message: string,
    readonly field?: CredentialsFormField
  ) {
    super(message)
  }
}

export const getAuthStatus = (error: unknown) =>
  isAxiosError(error) ? error.response?.status : undefined

export function describeAuthError(error: unknown, fallback: string): AuthError {
  if (error instanceof AuthError) {
    return error
  }

  switch (getAuthStatus(error)) {
    case HttpStatusCode.Unauthorized:
      return new AuthError('Invalid username or password.')
    case HttpStatusCode.Conflict:
      return new AuthError('This username is already taken.', 'username')
    case HttpStatusCode.TooManyRequests:
      return new AuthError('Too many sign-in attempts. Try again later.')
    case HttpStatusCode.UnprocessableEntity:
      return describeInvalidFields(error)
    default:
      return new AuthError(fallback)
  }
}

function describeInvalidFields(error: unknown): AuthError {
  const detail: unknown = isAxiosError(error)
    ? error.response?.data?.detail
    : undefined
  const field = Array.isArray(detail) ? detail[0]?.loc?.[1] : undefined

  switch (field) {
    case 'username':
      return new AuthError('Enter a valid username.', 'username')
    case 'password':
      return new AuthError('Enter a valid password.', 'password')
    case 'display_name':
      return new AuthError('Enter a valid display name.', 'displayName')
    default:
      return new AuthError('Check your details and try again.')
  }
}
