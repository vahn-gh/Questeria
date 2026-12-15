import { AuthError } from '../services/rest/AuthError'
import type { RegisterWithPasswordInput } from '../types/Auth'

export class CredentialsValidator {
  static validate(
    { username, password, displayName }: RegisterWithPasswordInput,
    isRegistration: boolean
  ): AuthError | null {
    if (!username || Array.from(username).length > 64) {
      return new AuthError('Enter a username of 1–64 characters.', 'username')
    }

    if (!password) {
      return new AuthError('Enter your password.', 'password')
    }

    const passwordLength = Array.from(password).length
    if (isRegistration && (passwordLength < 8 || passwordLength > 1024)) {
      return new AuthError('Enter a password of 8–1024 characters.', 'password')
    }

    if (displayName) {
      const displayNameLength = Array.from(displayName).length
      if (displayNameLength < 2 || displayNameLength > 32) {
        return new AuthError(
          'Enter a display name of 2–32 characters.',
          'displayName'
        )
      }
    }

    return null
  }
}
