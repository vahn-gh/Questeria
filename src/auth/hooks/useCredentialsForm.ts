import { useState } from 'react'

import { AuthError } from '../services/rest/AuthError'
import { useAuthStore } from '../store/AuthStore'
import { CredentialsValidator } from '../utils/CredentialsValidator'

export const useCredentialsForm = (isRegistration: boolean) => {
  const authStore = useAuthStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [issue, setIssue] = useState<AuthError | null>(null)
  const { isBusy, canRetryOpenSession } = authStore

  const submit = async () => {
    if (authStore.isBusy) {
      return
    }

    const credentials = {
      username: username.trim(),
      password,
    }
    const trimmedDisplayName = displayName.trim()
    const registration = {
      ...credentials,
      ...(trimmedDisplayName ? { displayName: trimmedDisplayName } : {}),
    }
    const validationIssue = CredentialsValidator.validate(
      registration,
      isRegistration
    )
    setIssue(validationIssue)
    if (validationIssue !== null) {
      return
    }

    try {
      if (isRegistration) {
        await authStore.register(registration)
      } else {
        await authStore.signIn(credentials)
      }
      setPassword('')
    } catch (error) {
      setIssue(
        error instanceof AuthError
          ? error
          : new AuthError("Couldn't sign in. Try again.")
      )
      if (authStore.canRetryOpenSession) {
        setPassword('')
      }
    }
  }

  const retry = async () => {
    setIssue(null)
    try {
      await authStore.retryOpenSession()
    } catch (error) {
      setIssue(
        error instanceof AuthError
          ? error
          : new AuthError("Couldn't finish signing in. Try again.")
      )
    }
  }

  const cancel = () => {
    authStore.cancelOpenSession()
    setIssue(null)
  }

  return {
    username,
    setUsername,
    password,
    setPassword,
    displayName,
    setDisplayName,
    issue,
    isBusy,
    canRetryOpenSession,
    submit,
    retry,
    cancel,
  }
}
