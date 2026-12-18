import { HttpStatusCode, isAxiosError } from 'axios'

type CredentialsFormField = 'username' | 'password' | 'displayName'

export interface AuthError {
  readonly message: string
  readonly field?: CredentialsFormField
}

export function createAuthError({
  message,
  field,
}: AuthError): Error & AuthError {
  const error = new Error(message)
  error.name = 'AuthError'

  return Object.assign(error, { field })
}

function isAuthError(error: unknown): error is Error & AuthError {
  return error instanceof Error && error.name === 'AuthError'
}

export function getAuthStatus(error: unknown) {
  const axiosError = isAxiosError(error)

  return axiosError ? error.response?.status : undefined
}

export function describeAuthError(error: unknown, fallback: string): AuthError {
  const authError = isAuthError(error)
  if (authError) {
    return error
  }

  const status = getAuthStatus(error)
  switch (status) {
    case HttpStatusCode.Unauthorized:
      return { message: 'Invalid username or password.' }
    case HttpStatusCode.Conflict:
      return { message: 'This username is already taken.', field: 'username' }
    case HttpStatusCode.TooManyRequests:
      return { message: 'Too many sign-in attempts. Try again later.' }
    case HttpStatusCode.UnprocessableEntity:
      return describeInvalidFields(error)
    default:
      return { message: fallback }
  }
}

function describeInvalidFields(error: unknown): AuthError {
  const axiosError = isAxiosError(error)
  const detail: unknown = axiosError ? error.response?.data?.detail : undefined
  const hasFieldDetails = Array.isArray(detail)
  const field = hasFieldDetails ? detail[0]?.loc?.[1] : undefined

  switch (field) {
    case 'username':
      return { message: 'Enter a valid username.', field: 'username' }
    case 'password':
      return { message: 'Enter a valid password.', field: 'password' }
    case 'display_name':
      return { message: 'Enter a valid display name.', field: 'displayName' }
    default:
      return { message: 'Check your details and try again.' }
  }
}
