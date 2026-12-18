import type { ScreenProps } from 'shared/navigation/types/NavigationParams'
import type { Screens } from 'shared/navigation/types/Screens'

import { CredentialsFormContainer } from '../components/CredentialsForm'
import { CredentialsFormMode } from '../types/Auth'

type Props = ScreenProps<Screens.RegisterScreen>

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <CredentialsFormContainer
      mode={CredentialsFormMode.Register}
      onChangeScreen={() => navigation.goBack()}
    />
  )
}
