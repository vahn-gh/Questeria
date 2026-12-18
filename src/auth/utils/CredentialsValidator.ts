import type { AuthError } from '../services/rest/AuthError'
import {
  CredentialsFormMode,
  type RegisterWithPasswordInput,
} from '../types/Auth'

export class CredentialsValidator {
  static validate(
    { username, password, displayName }: RegisterWithPasswordInput,
    mode: CredentialsFormMode
  ): AuthError | null {
    const usernameLength = Array.from(username).length
    if (usernameLength < 1 || usernameLength > 64) {
      return {
        message: 'Enter a username of 1–64 characters.',
        field: 'username',
      }
    }

    if (!password) {
      return { message: 'Enter your password.', field: 'password' }
    }

    const passwordLength = Array.from(password).length
    if (
      mode === CredentialsFormMode.Register &&
      (passwordLength < 8 || passwordLength > 1024)
    ) {
      return {
        message: 'Enter a password of 8–1024 characters.',
        field: 'password',
      }
    }

    if (displayName) {
      const displayNameLength = Array.from(displayName).length
      if (displayNameLength < 2 || displayNameLength > 32) {
        return {
          message: 'Enter a display name of 2–32 characters.',
          field: 'displayName',
        }
      }
    }

    return null
  }
}
