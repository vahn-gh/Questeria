import type {
  RegisterWithPasswordInput,
  SignInWithPasswordInput,
} from '../types/Auth'

export type SessionTokens = {
  accessToken: string
  refreshToken: string
}

export type SessionCredentials = SessionTokens & {
  apiOrigin: string
  accountId?: string
}

export enum SessionInputType {
  Registration = 'registration',
  Credentials = 'credentials',
  Tokens = 'tokens',
}

export type SessionInput =
  | {
      type: SessionInputType.Registration
      registration: RegisterWithPasswordInput
    }
  | { type: SessionInputType.Credentials; credentials: SignInWithPasswordInput }
  | { type: SessionInputType.Tokens; tokens: SessionTokens }
