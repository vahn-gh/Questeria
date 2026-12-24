import { TurboModuleRegistry, type TurboModule } from 'react-native'

export type SessionRecord = {
  accountId: string
  accessToken: string
  refreshToken: string
  apiOrigin: string
}

export interface Spec extends TurboModule {
  saveSession(record: SessionRecord): Promise<void>
  loadSession(): Promise<SessionRecord | null>
  clearSession(): Promise<void>
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeAuth')
