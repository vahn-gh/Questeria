import { observer } from 'mobx-react-lite'
import { ScrollView, TextInput, type TextInputProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet } from 'react-native-unistyles'

import { Button } from 'shared/components/Button'
import { Typography } from 'shared/components/Typography'
import { CommonStyles } from 'shared/theme/commonStyles'

import { useCredentialsForm } from '../hooks/useCredentialsForm'
import { CredentialsFormMode } from '../types/Auth'

interface Props {
  mode: CredentialsFormMode
  onChangeScreen: () => void
}

interface FormConfig {
  heading: string
  submitLabel: string
  changeScreenLabel: string
  passwordAutoComplete: TextInputProps['autoComplete']
  showDisplayName: boolean
}

const FORM_CONFIG_MAP: Record<CredentialsFormMode, FormConfig> = {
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

type FormState = ReturnType<typeof useCredentialsForm>

export const CredentialsFormContainer: React.FC<Props> = observer(
  ({ mode, onChangeScreen }) => {
    const form = useCredentialsForm(mode)
    const config = FORM_CONFIG_MAP[mode]

    return (
      <SafeAreaView style={ss.screen}>
        <ScrollView
          contentContainerStyle={ss.content}
          keyboardShouldPersistTaps="handled"
        >
          <Typography type="h2" accessibilityRole="header">
            {config.heading}
          </Typography>

          {form.canRetryOpenSession ? (
            <RetrySession form={form} />
          ) : (
            <CredentialsForm
              config={config}
              form={form}
              onChangeScreen={onChangeScreen}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    )
  }
)

interface FormProps {
  config: FormConfig
  form: FormState
  onChangeScreen: () => void
}

const CredentialsForm: React.FC<FormProps> = ({
  config,
  form,
  onChangeScreen,
}) => {
  const {
    username,
    setUsername,
    password,
    setPassword,
    displayName,
    setDisplayName,
    authError,
    isBusy,
    submit,
  } = form
  const errors = { [authError?.field ?? 'form']: authError?.message }

  return (
    <>
      <Field
        label="Username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        editable={!isBusy}
        value={username}
        onChangeText={setUsername}
        error={errors.username}
      />
      <Field
        label="Password"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={config.passwordAutoComplete}
        editable={!isBusy}
        value={password}
        onChangeText={setPassword}
        error={errors.password}
      />
      <DisplayNameField
        visible={config.showDisplayName}
        editable={!isBusy}
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.displayName}
      />
      <ErrorMessage message={errors.form} type="p1" />
      <Button loading={isBusy} onPress={submit}>
        {config.submitLabel}
      </Button>
      <Button disabled={isBusy} onPress={onChangeScreen}>
        {config.changeScreenLabel}
      </Button>
    </>
  )
}

const RetrySession = ({ form }: { form: FormState }) => {
  const { authError, isBusy, retry, cancel } = form

  return (
    <>
      <Typography type="p1" accessibilityLiveRegion="polite">
        {authError?.message ?? 'Finish signing in to your account.'}
      </Typography>
      <Button loading={isBusy} onPress={retry}>
        Retry
      </Button>
      <Button disabled={isBusy} onPress={cancel}>
        Cancel
      </Button>
    </>
  )
}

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

type DisplayNameFieldProps = Omit<FieldProps, 'label'> & { visible: boolean }

const DisplayNameField = ({ visible, ...props }: DisplayNameFieldProps) => {
  if (!visible) {
    return null
  }

  return <Field label="Display name (optional)" {...props} />
}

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
  screen: CommonStyles.merge([
    CommonStyles.flex1,
    { backgroundColor: theme.colors.Tertiary },
  ]),
  content: CommonStyles.merge([CommonStyles.p24, CommonStyles.gap12]),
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
