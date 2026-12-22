import { ERROR_MESSAGES } from 'shared/error/constants'

import type { SessionTokens } from './types'

export class SessionValidator {
  static validateTokens({ accessToken, refreshToken }: SessionTokens): void {
    if (
      typeof accessToken !== 'string' ||
      !accessToken ||
      typeof refreshToken !== 'string' ||
      !refreshToken
    ) {
      throw new Error(ERROR_MESSAGES.INVALID_SIGN_IN_RESPONSE)
    }
  }
}
