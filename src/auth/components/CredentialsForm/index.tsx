import { observer } from 'mobx-react-lite'

import { Button } from 'shared/components/Button'
import { LabelInput } from 'shared/components/LabelInput'
import { Typography } from 'shared/components/Typography'

import { useCredentialsForm } from '../../hooks/useCredentialsForm'
import type { CredentialsFormMode } from '../../types/Auth'
import { FORM_CONFIG_MAP } from './constants'

interface Props {
  mode: CredentialsFormMode
  onChangeScreen: () => void
}

export const CredentialsForm: React.FC<Props> = observer(
  ({ mode, onChangeScreen }) => {
    const {
      state,
      setState,
      actions,
      validation,
      authError,
      isAuthInProgress,
      canRetryOpenSession: showSignInRetry,
    } = useCredentialsForm(mode)

    const formConfig = FORM_CONFIG_MAP[mode]

    return (
      <>
        <Typography type="h2" accessibilityRole="header">
          {formConfig.heading}
        </Typography>

        {showSignInRetry ? (
          <>
            <Typography type="p1" accessibilityLiveRegion="polite">
              Finish signing in to your account.
            </Typography>
            <Button loading={isAuthInProgress} onPress={actions.retry}>
              Retry
            </Button>
            <Button disabled={isAuthInProgress} onPress={actions.cancel}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <LabelInput
              label="Username"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              disabled={isAuthInProgress}
              value={state.username}
              onChange={setState.username}
              error={
                validation.isUsernameValid
                  ? undefined
                  : 'Enter a valid username.'
              }
            />
            <LabelInput
              label="Password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={formConfig.passwordAutoComplete}
              disabled={isAuthInProgress}
              value={state.password}
              onChange={setState.password}
              error={
                validation.isPasswordValid
                  ? undefined
                  : 'Enter a valid password.'
              }
            />
            {formConfig.showDisplayName && (
              <LabelInput
                label="Display name (optional)"
                disabled={isAuthInProgress}
                value={state.displayName}
                onChange={setState.displayName}
                error={
                  validation.isDisplayNameValid
                    ? undefined
                    : 'Enter a valid display name.'
                }
              />
            )}

            <Button loading={isAuthInProgress} onPress={actions.submit}>
              {formConfig.submitLabel}
            </Button>
            <Button disabled={isAuthInProgress} onPress={onChangeScreen}>
              {formConfig.changeScreenLabel}
            </Button>
          </>
        )}

        {authError ? (
          <Typography
            type="p1"
            color="Quaternary"
            accessibilityLiveRegion="polite"
          >
            {authError}
          </Typography>
        ) : null}
      </>
    )
  }
)
