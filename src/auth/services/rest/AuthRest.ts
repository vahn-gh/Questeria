import { singleton } from 'tsyringe'

import { AbstractRest } from 'shared/services/AbstractRest'

import type {
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../../types/Auth'

type IssuedSessionTokenResponse = {
  access_token: string
}

@singleton()
export class AuthRest extends AbstractRest {
  get apiOrigin() {
    return this.api.defaults.baseURL
  }

  /** @throws {Error} */
  async register({
    username,
    password,
    displayName,
  }: RegisterWithPasswordInput): Promise<string> {
    const { data } = await this.api.post<IssuedSessionTokenResponse>(
      '/auth/register',
      {
        username,
        password,
        display_name: displayName,
      }
    )

    return data.access_token
  }

  /** @throws {Error} */
  async signIn(credentials: SignInWithPasswordInput): Promise<string> {
    const { data } = await this.api.post<IssuedSessionTokenResponse>(
      '/auth/sign-in',
      credentials
    )

    return data.access_token
  }

  /** @throws {Error} */
  async signOut(sessionToken: string): Promise<void> {
    await this.api.post('/auth/sign-out', undefined, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    })
  }
}
