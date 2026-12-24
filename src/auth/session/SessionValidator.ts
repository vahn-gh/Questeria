import { AppError } from 'shared/error/AppError'
import { ErrorSlug } from 'shared/error/ErrorSlug'

import type { SessionTokens } from './types'

export class SessionValidator {
  static validateTokens({ accessToken, refreshToken }: SessionTokens): void {
    if (
      typeof accessToken !== 'string' ||
      !accessToken ||
      typeof refreshToken !== 'string' ||
      !refreshToken
    ) {
      throw new AppError(ErrorSlug.InvalidSignInResponse)
    }
  }
}
