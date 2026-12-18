import type { ScreenProps } from 'shared/navigation/types/NavigationParams'
import { Screens } from 'shared/navigation/types/Screens'

import { CredentialsForm } from '../components/CredentialsForm'
import { FormContainer } from '../components/FormContainer'
import { CredentialsFormMode } from '../types/Auth'

type Props = ScreenProps<Screens.SignInScreen>

export const SignInScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <FormContainer>
      <CredentialsForm
        mode={CredentialsFormMode.SignIn}
        onChangeScreen={() => navigation.navigate(Screens.RegisterScreen)}
      />
    </FormContainer>
  )
}
