import type { ScreenProps } from 'shared/navigation/types/NavigationParams'
import { Screens } from 'shared/navigation/types/Screens'

import { CredentialsFormContainer } from '../components/CredentialsForm'
import { CredentialsFormMode } from '../types/Auth'

type Props = ScreenProps<Screens.SignInScreen>

export const SignInScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <CredentialsFormContainer
      mode={CredentialsFormMode.SignIn}
      onChangeScreen={() => navigation.navigate(Screens.RegisterScreen)}
    />
  )
}
