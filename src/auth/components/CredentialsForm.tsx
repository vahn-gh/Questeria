import { observer } from 'mobx-react-lite'
import { ScrollView, TextInput, type TextInputProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet } from 'react-native-unistyles'

import { Button } from 'shared/components/Button'
import { Typography } from 'shared/components/Typography'

import { useCredentialsForm } from '../hooks/useCredentialsForm'

type Props = {
  isRegistration?: boolean
  onChangeScreen: () => void
}

export const CredentialsForm: React.FC<Props> = observer(
  ({ isRegistration = false, onChangeScreen }) => {
    const {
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
    } = useCredentialsForm(isRegistration)
    const title = isRegistration ? 'Create account' : 'Sign in'

    return (
      <SafeAreaView style={ss.screen}>
        <ScrollView
          contentContainerStyle={ss.content}
          keyboardShouldPersistTaps="handled"
        >
          <Typography type="h2" accessibilityRole="header">
            {title}
          </Typography>
          {canRetryOpenSession ? (
            <>
              <Typography type="p1" accessibilityLiveRegion="polite">
                {issue?.message ?? 'Finish signing in to your account.'}
              </Typography>
              <Button loading={isBusy} onPress={retry}>
                Retry
              </Button>
              <Button disabled={isBusy} onPress={cancel}>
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
                editable={!isBusy}
                value={username}
                onChangeText={setUsername}
                error={issue?.field === 'username' ? issue.message : undefined}
              />
              <Field
                label="Password"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete={
                  isRegistration ? 'new-password' : 'current-password'
                }
                editable={!isBusy}
                value={password}
                onChangeText={setPassword}
                error={issue?.field === 'password' ? issue.message : undefined}
              />
              {isRegistration && (
                <Field
                  label="Display name (optional)"
                  editable={!isBusy}
                  value={displayName}
                  onChangeText={setDisplayName}
                  error={
                    issue?.field === 'displayName' ? issue.message : undefined
                  }
                />
              )}
              {issue && !issue.field && (
                <Typography
                  type="p1"
                  color="Quaternary"
                  accessibilityLiveRegion="polite"
                >
                  {issue.message}
                </Typography>
              )}
              <Button loading={isBusy} onPress={submit}>
                {title}
              </Button>
              <Button disabled={isBusy} onPress={onChangeScreen}>
                {isRegistration ? 'Back to sign in' : 'Create an account'}
              </Button>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    )
  }
)

type FieldProps = TextInputProps & {
  label: string
  error?: string
}

const Field: React.FC<FieldProps> = ({ label, error, ...props }) => {
  return (
    <>
      <Typography type="p1">{label}</Typography>
      <TextInput accessibilityLabel={label} style={ss.input} {...props} />
      {error && (
        <Typography
          type="p2"
          color="Quaternary"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Typography>
      )}
    </>
  )
}

const ss = StyleSheet.create(theme => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.Tertiary,
  },
  content: {
    padding: 24,
    gap: 12,
  },
  input: {
    borderColor: theme.colors.Outline,
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    color: theme.colors.Primary,
    fontSize: 16,
  },
}))
