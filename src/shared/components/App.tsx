import '@abraham/reflection'

import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { CommonStyles } from 'shared/theme/commonStyles'

import { ApplicationErrorBoundary } from './ErrorBoundary'
import { SplashScreen } from './SplashScreen'

function App() {
  return <AppContent />
}

function AppContent() {
  return (
    <GestureHandlerRootView style={CommonStyles.flex1}>
      <SafeAreaProvider>
        <Load />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const Load = () => {
  return (
    <>
      <ApplicationErrorBoundary />

      <SplashScreen />
    </>
  )
}

export default App
