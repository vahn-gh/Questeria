import { Button } from 'shared/components/Button'
import { Typography } from 'shared/components/Typography'

interface Props {
  message?: string
  isAuthOperationInProgress: boolean
  onRetry: () => void
  onCancel: () => void
}

export const FinishSignIn: React.FC<Props> = ({
  message = 'Finish signing in to your account.',
  isAuthOperationInProgress,
  onRetry,
  onCancel,
}) => (
  <>
    <Typography type="p1" accessibilityLiveRegion="polite">
      {message}
    </Typography>
    <Button loading={isAuthOperationInProgress} onPress={onRetry}>
      Retry
    </Button>
    <Button disabled={isAuthOperationInProgress} onPress={onCancel}>
      Cancel
    </Button>
  </>
)
