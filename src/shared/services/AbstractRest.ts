import axios from 'axios'
import { Platform } from 'react-native'

import { API_TIMEOUT } from 'shared/error/constants'

const DEBUG_API_URLS = {
  ios: 'http://localhost:8000',
  android: 'http://10.0.2.2:8000',
}

const apiConfig = {
  // TODO: Configure the production API base URL before shipping a release.
  baseURL: __DEV__ ? Platform.select(DEBUG_API_URLS) : undefined,
  timeout: API_TIMEOUT,
}

export const Api = axios.create(apiConfig)

export abstract class AbstractRest {
  readonly api = Api
}
