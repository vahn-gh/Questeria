import { observer } from 'mobx-react-lite'
import { TextInput, type TextInputProps } from 'react-native'
import { StyleSheet } from 'react-native-unistyles'

import { Button } from 'shared/components/Button'
import { Typography } from 'shared/components/Typography'
import { CommonStyles } from 'shared/theme/commonStyles'

import { useCredentialsForm } from '../../hooks/useCredentialsForm'
import { CredentialsFormField } from '../../services/rest/AuthError'
import type { CredentialsFormMode } from '../../types/Auth'
import { FORM_CONFIG_MAP } from './constants'

interface Props {
  mode: CredentialsFormMode
  onChangeScreen: () => void
}

export const CredentialsForm: React.FC<Props> = observer(
  ({ mode, onChangeScreen }) => {
    const {
      username,
      setUsername,
      password,
      setPassword,
      displayName,
      setDisplayName,
      authError,
      isAuthInProgress,
      canRetryOpenSession: showSignInRetry,
      submit,
      retry,
      cancel,
    } = useCredentialsForm(mode)
    const config = FORM_CONFIG_MAP[mode]

    const getErrorMessage = (field?: CredentialsFormField) =>
      authError && authError.field === field ? authError.message : undefined

    return (
      <>
        <Typography type="h2" accessibilityRole="header">
          {config.heading}
        </Typography>

        {showSignInRetry ? (
          <>
            <Typography type="p1" accessibilityLiveRegion="polite">
              {authError?.message ?? 'Finish signing in to your account.'}
            </Typography>
            <Button loading={isAuthInProgress} onPress={retry}>
              Retry
            </Button>
            <Button disabled={isAuthInProgress} onPress={cancel}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Field
              label="Username"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              editable={!isAuthInProgress}
              value={username}
              onChangeText={setUsername}
              error={getErrorMessage(CredentialsFormField.Username)}
            />
            <Field
              label="Password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={config.passwordAutoComplete}
              editable={!isAuthInProgress}
              value={password}
              onChangeText={setPassword}
              error={getErrorMessage(CredentialsFormField.Password)}
            />
            {config.showDisplayName && (
              <Field
                label="Display name (optional)"
                editable={!isAuthInProgress}
                value={displayName}
                onChangeText={setDisplayName}
                error={getErrorMessage(CredentialsFormField.DisplayName)}
              />
            )}
            <ErrorMessage message={getErrorMessage()} type="p1" />
            <Button loading={isAuthInProgress} onPress={submit}>
              {config.submitLabel}
            </Button>
            <Button disabled={isAuthInProgress} onPress={onChangeScreen}>
              {config.changeScreenLabel}
            </Button>
          </>
        )}
      </>
    )
  }
)

type FieldProps = TextInputProps & {
  label: string
  error?: string
}

const Field: React.FC<FieldProps> = ({ label, error, ...props }) => (
  <>
    <Typography type="p1">{label}</Typography>
    <TextInput accessibilityLabel={label} style={ss.input} {...props} />
    <ErrorMessage message={error} type="p2" />
  </>
)

interface ErrorMessageProps {
  message?: string
  type: 'p1' | 'p2'
}

const ErrorMessage = ({ message, type }: ErrorMessageProps) => {
  if (!message) {
    return null
  }

  return (
    <Typography type={type} color="Quaternary" accessibilityLiveRegion="polite">
      {message}
    </Typography>
  )
}

const ss = StyleSheet.create(theme => ({
  input: CommonStyles.merge([
    CommonStyles.p12,
    {
      borderColor: theme.colors.Outline,
      borderWidth: 1,
      borderRadius: 6,
      color: theme.colors.Primary,
      fontSize: 16,
    },
  ]),
}))
