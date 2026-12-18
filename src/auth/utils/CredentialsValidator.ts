import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  MIN_DISPLAY_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  MIN_USERNAME_LENGTH,
} from '../constants/limits'
import { AuthError, CredentialsFormField } from '../services/rest/AuthError'
import {
  CredentialsFormMode,
  type RegisterWithPasswordInput,
} from '../types/Auth'

export class CredentialsValidator {
  static validate(
    { username, password, displayName }: RegisterWithPasswordInput,
    mode: CredentialsFormMode
  ): AuthError | null {
    return (
      CredentialsValidator.validateUsername(username) ??
      CredentialsValidator.validatePassword(password, mode) ??
      CredentialsValidator.validateDisplayName(displayName)
    )
  }

  private static validateUsername(username: string): AuthError | null {
    const length = Array.from(username).length
    if (length < MIN_USERNAME_LENGTH || length > MAX_USERNAME_LENGTH) {
      return new AuthError(
        `Enter a username of ${MIN_USERNAME_LENGTH}–${MAX_USERNAME_LENGTH} characters.`,
        CredentialsFormField.Username
      )
    }

    return null
  }

  private static validatePassword(
    password: string,
    mode: CredentialsFormMode
  ): AuthError | null {
    if (!password) {
      return new AuthError(
        'Enter your password.',
        CredentialsFormField.Password
      )
    }

    if (mode === CredentialsFormMode.SignIn) {
      return null
    }

    const length = Array.from(password).length
    if (length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) {
      return new AuthError(
        `Enter a password of ${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH} characters.`,
        CredentialsFormField.Password
      )
    }

    return null
  }

  private static validateDisplayName(displayName?: string): AuthError | null {
    if (!displayName) {
      return null
    }

    const length = Array.from(displayName).length
    if (length < MIN_DISPLAY_NAME_LENGTH || length > MAX_DISPLAY_NAME_LENGTH) {
      return new AuthError(
        `Enter a display name of ${MIN_DISPLAY_NAME_LENGTH}–${MAX_DISPLAY_NAME_LENGTH} characters.`,
        CredentialsFormField.DisplayName
      )
    }

    return null
  }
}
