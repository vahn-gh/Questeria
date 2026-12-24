import { useCallback, useState } from 'react'

import { ErrorAPI } from 'shared/error/ErrorAPI'

import { useAuthStore } from '../store/AuthStore'
import {
  CredentialsFormMode,
  type RegisterWithPasswordInput,
} from '../types/Auth'
import { CredentialsValidator } from '../utils/CredentialsValidator'

const normalizeCredentials = (
  username: string,
  password: string,
  displayName: string,
  mode: CredentialsFormMode
): RegisterWithPasswordInput => {
  const credentials = {
    username: username.trim(),
    password,
  }
  const trimmedDisplayName = displayName?.trim()

  if (mode === CredentialsFormMode.Register && trimmedDisplayName) {
    return {
      ...credentials,
      displayName: trimmedDisplayName,
    }
  }

  return credentials
}

export const useCredentialsForm = (mode: CredentialsFormMode) => {
  const authStore = useAuthStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [isUsernameValid, setIsUsernameValid] = useState(true)
  const [isPasswordValid, setIsPasswordValid] = useState(true)
  const [isDisplayNameValid, setIsDisplayNameValid] = useState(true)
  const [authError, setAuthError] = useState<string>()
  const { isAuthInProgress, canRetryOpenSession } = authStore

  const validateFields = useCallback(
    (credentials: RegisterWithPasswordInput) => {
      const usernameValid = CredentialsValidator.validateUsername(
        credentials.username
      )
      const passwordValid = CredentialsValidator.validatePassword(
        credentials.password,
        mode
      )
      const displayNameValid = CredentialsValidator.validateDisplayName(
        credentials.displayName
      )

      setIsUsernameValid(usernameValid)
      setIsPasswordValid(passwordValid)
      setIsDisplayNameValid(displayNameValid)

      return usernameValid && passwordValid && displayNameValid
    },
    [mode]
  )

  const submit = useCallback(async () => {
    if (authStore.isAuthInProgress) {
      return
    }

    setAuthError(undefined)

    const credentials = normalizeCredentials(
      username,
      password,
      displayName,
      mode
    )

    if (!validateFields(credentials)) {
      return
    }

    try {
      if (mode === CredentialsFormMode.Register) {
        await authStore.register(credentials)
      } else {
        await authStore.signIn(credentials)
      }
    } catch (error) {
      const parsedError = ErrorAPI.parse(error)
      setAuthError(parsedError.message)

      if (!authStore.canRetryOpenSession) {
        return
      }
    }

    setPassword('')
  }, [authStore, displayName, mode, password, username, validateFields])

  const retry = useCallback(async () => {
    setAuthError(undefined)

    try {
      await authStore.retryOpenSession()
    } catch (error) {
      const parsedError = ErrorAPI.parse(error)
      setAuthError(parsedError.message)
    }
  }, [authStore])

  const cancel = useCallback(() => {
    authStore.cancelOpenSession()

    setAuthError(undefined)
  }, [authStore])

  return {
    state: {
      username,
      password,
      displayName,
    },
    setState: {
      username: setUsername,
      password: setPassword,
      displayName: setDisplayName,
    },
    actions: {
      submit,
      retry,
      cancel,
    },
    validation: {
      isUsernameValid,
      isPasswordValid,
      isDisplayNameValid,
    },
    authError,
    isAuthInProgress,
    canRetryOpenSession,
  }
}
