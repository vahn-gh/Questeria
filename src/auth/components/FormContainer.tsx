import { ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet } from 'react-native-unistyles'

import { CommonStyles } from 'shared/theme/commonStyles'

interface Props {
  children: React.ReactNode
}

export const FormContainer: React.FC<Props> = ({ children }) => (
  <SafeAreaView style={ss.screen}>
    <ScrollView
      contentContainerStyle={ss.content}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  </SafeAreaView>
)

const ss = StyleSheet.create(theme => ({
  screen: CommonStyles.merge([
    CommonStyles.flex1,
    {
      backgroundColor: theme.colors.Tertiary,
    },
  ]),
  content: CommonStyles.merge([CommonStyles.p24, CommonStyles.gap12]),
}))
