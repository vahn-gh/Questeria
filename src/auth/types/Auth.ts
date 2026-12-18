import type { SessionRecord } from '../native/specs/NativeAuth'

export enum CredentialsFormMode {
  SignIn = 'SignIn',
  Register = 'Register',
}

export type SignInWithPasswordInput = {
  username: string
  password: string
}

export type RegisterWithPasswordInput = SignInWithPasswordInput & {
  displayName?: string
}

export type SignedInAccountProfile = {
  accountId: string
  username: string | null
  displayName: string | null
}

export type ActiveAccountSession = Readonly<SessionRecord> & {
  readonly signal: AbortSignal
}
