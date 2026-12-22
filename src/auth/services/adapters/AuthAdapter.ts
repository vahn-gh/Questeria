import type { SessionTokens } from '../../session/types'
import type {
  RegisterWithPasswordInput,
  SignedInAccountProfile,
} from '../../types/Auth'

export interface AccessTokenResponse {
  access_token: string
}

export interface SessionTokensResponse extends AccessTokenResponse {
  refresh_token: string
}

export interface SignedInAccountProfileResponse {
  account_id: string
  username: string | null
  display_name: string | null
}

export class AuthAdapter {
  static formatRegistration({
    username,
    password,
    displayName,
  }: RegisterWithPasswordInput) {
    return { username, password, display_name: displayName }
  }

  static readSessionTokens(response: SessionTokensResponse): SessionTokens {
    return {
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
    }
  }

  static formatRefresh(refreshToken: string) {
    return { refresh_token: refreshToken }
  }

  static readAccessToken(response: AccessTokenResponse): string {
    return response.access_token
  }

  static formatAccountProfile(
    response: SignedInAccountProfileResponse
  ): SignedInAccountProfile {
    return {
      accountId: response.account_id,
      username: response.username,
      displayName: response.display_name,
    }
  }
}
