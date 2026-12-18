import type { ScreenProps } from 'shared/navigation/types/NavigationParams'
import type { Screens } from 'shared/navigation/types/Screens'

import { CredentialsForm } from '../components/CredentialsForm'
import { FormContainer } from '../components/FormContainer'
import { CredentialsFormMode } from '../types/Auth'

type Props = ScreenProps<Screens.RegisterScreen>

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <FormContainer>
      <CredentialsForm
        mode={CredentialsFormMode.Register}
        onChangeScreen={() => navigation.goBack()}
      />
    </FormContainer>
  )
}
