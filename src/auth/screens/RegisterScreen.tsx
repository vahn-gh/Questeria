import type { ScreenProps } from 'shared/navigation/types/NavigationParams'
import type { Screens } from 'shared/navigation/types/Screens'

import { CredentialsForm } from '../components/CredentialsForm'

type Props = ScreenProps<Screens.RegisterScreen>

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <CredentialsForm
      isRegistration
      onChangeScreen={() => navigation.goBack()}
    />
  )
}
