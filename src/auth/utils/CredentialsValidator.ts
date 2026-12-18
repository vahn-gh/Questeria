import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  MIN_DISPLAY_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  MIN_USERNAME_LENGTH,
} from '../constants/limits'
import { CredentialsFormMode } from '../types/Auth'

export class CredentialsValidator {
  static validateUsername(username: string): boolean {
    const length = Array.from(username).length

    return length >= MIN_USERNAME_LENGTH && length <= MAX_USERNAME_LENGTH
  }

  static validatePassword(
    password: string,
    mode: CredentialsFormMode
  ): boolean {
    if (mode === CredentialsFormMode.SignIn) {
      return password.length > 0
    }

    const length = Array.from(password).length

    return length >= MIN_PASSWORD_LENGTH && length <= MAX_PASSWORD_LENGTH
  }

  static validateDisplayName(displayName?: string): boolean {
    if (!displayName) {
      return true
    }

    const length = Array.from(displayName).length

    return (
      length >= MIN_DISPLAY_NAME_LENGTH && length <= MAX_DISPLAY_NAME_LENGTH
    )
  }
}
