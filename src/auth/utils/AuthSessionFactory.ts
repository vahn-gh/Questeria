import type { AuthRest } from '../services/rest/AuthRest'
import type {
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../types/Auth'

export enum SessionInputType {
  Registration = 'registration',
  Credentials = 'credentials',
  SessionToken = 'sessionToken',
}

export type SessionInput =
  | {
      type: SessionInputType.Registration
      registration: RegisterWithPasswordInput
    }
  | { type: SessionInputType.Credentials; credentials: SignInWithPasswordInput }
  | { type: SessionInputType.SessionToken; sessionToken: string }

export class AuthSessionFactory {
  constructor(
    private readonly input: SessionInput,
    private readonly authRest: AuthRest
  ) {}

  async create(): Promise<string> {
    switch (this.input.type) {
      case SessionInputType.Registration:
        return this.authRest.register(this.input.registration)
      case SessionInputType.Credentials:
        return this.authRest.signIn(this.input.credentials)
      case SessionInputType.SessionToken:
        return this.input.sessionToken
    }
  }
}
