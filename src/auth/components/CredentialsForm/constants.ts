import type { TextInputProps } from 'react-native'

import { CredentialsFormMode } from '../../types/Auth'

interface FormConfig {
  heading: string
  submitLabel: string
  changeScreenLabel: string
  passwordAutoComplete: TextInputProps['autoComplete']
  showDisplayName: boolean
}

export const FORM_CONFIG_MAP: Record<CredentialsFormMode, FormConfig> = {
  [CredentialsFormMode.SignIn]: {
    heading: 'Sign in',
    submitLabel: 'Sign in',
    changeScreenLabel: 'Create an account',
    passwordAutoComplete: 'current-password',
    showDisplayName: false,
  },
  [CredentialsFormMode.Register]: {
    heading: 'Create account',
    submitLabel: 'Create account',
    changeScreenLabel: 'Back to sign in',
    passwordAutoComplete: 'new-password',
    showDisplayName: true,
  },
}
