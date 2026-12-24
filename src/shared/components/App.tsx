import '@abraham/reflection'

import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ApplicationErrorBoundary } from 'shared/error/ErrorBoundary'
import { CommonStyles } from 'shared/theme/commonStyles'

import { SplashScreen } from './SplashScreen'
import { Toast } from './Toast'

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
      <Toast
        ref={c => {
          if (c) {
            Toast.instance = c
          }
        }}
      />
    </>
  )
}

export default App
