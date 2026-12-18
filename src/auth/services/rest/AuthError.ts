import { HttpStatusCode, isAxiosError } from 'axios'

export enum CredentialsFormField {
  Username = 'username',
  Password = 'password',
  DisplayName = 'displayName',
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly field?: CredentialsFormField
  ) {
    super(message)
    this.name = 'AuthError'
  }

  static getStatus(error: unknown) {
    return isAxiosError(error) ? error.response?.status : undefined
  }

  static from(error: unknown, fallback: string): AuthError {
    if (error instanceof AuthError) {
      return error
    }

    switch (AuthError.getStatus(error)) {
      case HttpStatusCode.Unauthorized:
        return new AuthError('Invalid username or password.')
      case HttpStatusCode.Conflict:
        return new AuthError(
          'This username is already taken.',
          CredentialsFormField.Username
        )
      case HttpStatusCode.TooManyRequests:
        return new AuthError('Too many sign-in attempts. Try again later.')
      case HttpStatusCode.UnprocessableEntity:
        return AuthError.fromInvalidFields(error)
      default:
        return new AuthError(fallback)
    }
  }

  private static fromInvalidFields(error: unknown): AuthError {
    const detail: unknown = isAxiosError(error)
      ? error.response?.data?.detail
      : undefined
    const field = Array.isArray(detail) ? detail[0]?.loc?.[1] : undefined

    switch (field) {
      case 'username':
        return new AuthError(
          'Enter a valid username.',
          CredentialsFormField.Username
        )
      case 'password':
        return new AuthError(
          'Enter a valid password.',
          CredentialsFormField.Password
        )
      case 'display_name':
        return new AuthError(
          'Enter a valid display name.',
          CredentialsFormField.DisplayName
        )
      default:
        return new AuthError('Check your details and try again.')
    }
  }
}
