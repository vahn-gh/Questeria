import type {
  RegisterWithPasswordInput,
  SignedInAccountProfile,
} from '../../types/Auth'

export interface IssuedSessionTokenResponse {
  access_token: string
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

  static readSessionToken(response: IssuedSessionTokenResponse): string {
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
