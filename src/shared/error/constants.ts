import { ErrorSlug } from './ErrorSlug'

export const API_TIMEOUT = 20000

export const ERROR_MESSAGES: Record<ErrorSlug, string> = {
  [ErrorSlug.InvalidCredentials]: 'Invalid username or password.',
  [ErrorSlug.InvalidAccessToken]: 'Your access token is no longer valid.',
  [ErrorSlug.SessionExpired]: 'Your sign-in expired. Sign in again.',
  [ErrorSlug.UsernameTaken]: 'Username is already taken.',
  [ErrorSlug.InvalidRegistrationPassword]:
    'Password must be 8–1024 characters.',
  [ErrorSlug.TooManySignInAttempts]:
    'Too many sign-in attempts. Try again later.',
  [ErrorSlug.InvalidSignInState]: 'Invalid sign-in state. Try again.',
  [ErrorSlug.ProviderSignInFailed]: 'Provider sign-in failed. Try again.',
  [ErrorSlug.ProviderSignInUnavailable]: 'Provider sign-in is unavailable.',
  [ErrorSlug.InvalidSyncToken]: 'Invalid sync token.',
  [ErrorSlug.SyncTokenExpired]: 'Sync token expired.',
  [ErrorSlug.ValidationFailed]: 'Check your input and try again.',

  [ErrorSlug.SessionSaveFailed]: "Couldn't save your session. Try again.",
  [ErrorSlug.SessionRestoreFailed]:
    "Couldn't restore the saved session. Try again.",
  [ErrorSlug.SessionClearFailed]:
    "Couldn't clear the saved session. Try again.",
  [ErrorSlug.InactiveSession]: 'This session is no longer active.',
  [ErrorSlug.InvalidSignInResponse]:
    'The sign-in response was invalid. Try again.',
  [ErrorSlug.SignInUnavailable]: 'Sign-in is unavailable in this build.',
  [ErrorSlug.SignOutFailed]: "Couldn't sign out. Try again.",

  [ErrorSlug.Network]: 'Check your internet connection and try again.',
  [ErrorSlug.Timeout]: 'The request timed out. Try again.',
  [ErrorSlug.Unknown]: 'Something broke (＃＞＜)\nPlease try again ( ; ω ; )',
}
