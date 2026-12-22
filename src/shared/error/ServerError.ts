export enum ServerError {
  Network = 'Network',
  Timeout = 'Timeout',
  SessionExpired = 'SessionExpired',
  Server = 'Server',
  Unknown = 'Unknown',
}

export enum ServerErrorMessage {
  InvalidCredentials = 'Could not validate credentials',
  UsernameTaken = 'Username is already taken',
  TooManySignInAttempts = 'Too many sign-in attempts',
  InvalidRegistrationPassword = 'Password must be 8–1024 characters',
  ProviderSignInUnavailable = 'Provider sign-in unavailable',
  InvalidSignInState = 'Invalid sign-in state',
  ProviderSignInFailed = 'Provider sign-in failed',
  InvalidSyncNumber = 'Invalid sync number',
  InvalidSyncToken = 'Invalid sync token',
  SyncTokenExpired = 'Sync token expired',
}

export interface ServerErrorResponse {
  name: ServerError
  message?: string
}

export const SERVER_ERRORS: unknown[] = Object.values(ServerError)
export const SERVER_ERROR_STATUS = 500
