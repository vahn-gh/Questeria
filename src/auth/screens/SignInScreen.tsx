import type { ScreenProps } from 'shared/navigation/types/NavigationParams'
import { Screens } from 'shared/navigation/types/Screens'

import { CredentialsForm } from '../components/CredentialsForm'

type Props = ScreenProps<Screens.SignInScreen>

export const SignInScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <CredentialsForm
      onChangeScreen={() => navigation.navigate(Screens.RegisterScreen)}
    />
  )
}
