import { useState } from 'react'

import { AuthError } from '../services/rest/AuthError'
import { useAuthStore } from '../store/AuthStore'
import {
  CredentialsFormMode,
  type RegisterWithPasswordInput,
} from '../types/Auth'
import { CredentialsValidator } from '../utils/CredentialsValidator'

function normalizeCredentials(
  { username, password, displayName }: RegisterWithPasswordInput,
  mode: CredentialsFormMode
): RegisterWithPasswordInput {
  const credentials = { username: username.trim(), password }
  const trimmedDisplayName = displayName?.trim()

  if (mode === CredentialsFormMode.Register && trimmedDisplayName) {
    return { ...credentials, displayName: trimmedDisplayName }
  }

  return credentials
}

export const useCredentialsForm = (mode: CredentialsFormMode) => {
  const authStore = useAuthStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authError, setAuthError] = useState<AuthError | null>(null)
  const { isAuthOperationInProgress, canRetryOpenSession } = authStore

  const runAuthAction = async (
    action: () => Promise<void>,
    fallback: string
  ) => {
    setAuthError(null)

    try {
      await action()
      return true
    } catch (error) {
      setAuthError(AuthError.from(error, fallback))
      return false
    }
  }

  const submit = async () => {
    if (authStore.isAuthOperationInProgress) {
      return
    }

    const credentials = normalizeCredentials(
      { username, password, displayName },
      mode
    )
    const validationError = CredentialsValidator.validate(credentials, mode)
    if (validationError !== null) {
      setAuthError(validationError)
      return
    }

    const authenticate =
      mode === CredentialsFormMode.Register
        ? () => authStore.register(credentials)
        : () => authStore.signIn(credentials)
    const signedIn = await runAuthAction(
      authenticate,
      "Couldn't sign in. Try again."
    )

    if (signedIn || authStore.canRetryOpenSession) {
      setPassword('')
    }
  }

  const retry = () =>
    runAuthAction(
      () => authStore.retryOpenSession(),
      "Couldn't finish signing in. Try again."
    )

  const cancel = () => {
    authStore.cancelOpenSession()
    setAuthError(null)
  }

  return {
    username,
    setUsername,
    password,
    setPassword,
    displayName,
    setDisplayName,
    authError,
    isAuthOperationInProgress,
    canRetryOpenSession,
    submit,
    retry,
    cancel,
  }
}
