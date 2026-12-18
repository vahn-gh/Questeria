import { TextInput } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'

import { Button } from 'shared/components/Button'
import { Typography } from 'shared/components/Typography'

import { createAuthError } from '../services/rest/AuthError'
import { useAuthStore } from '../store/AuthStore'
import { RegisterScreen } from './RegisterScreen'

jest.mock('../store/AuthStore', () => ({
  useAuthStore: jest.fn(),
}))
jest.mock('shared/components/Button', () => ({ Button: () => null }))
jest.mock('shared/components/Typography', () => ({ Typography: () => null }))
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}))
jest.mock('react-native-unistyles', () => ({
  StyleSheet: {
    create: (fn: (theme: { colors: object }) => unknown) => fn({ colors: {} }),
  },
}))

describe('RegisterScreen', () => {
  let view: ReactTestRenderer
  const store = {
    isBusy: false,
    canRetryOpenSession: false,
    register: jest.fn(),
    retryOpenSession: jest.fn(),
    cancelOpenSession: jest.fn(),
  }
  const screenProps = {
    navigation: { goBack: jest.fn() },
  } as unknown as Parameters<typeof RegisterScreen>[0]

  beforeEach(async () => {
    store.isBusy = false
    store.canRetryOpenSession = false
    store.register.mockReset().mockResolvedValue(undefined)
    store.retryOpenSession.mockReset()
    store.cancelOpenSession.mockReset()
    jest
      .mocked(useAuthStore)
      .mockReturnValue(store as unknown as ReturnType<typeof useAuthStore>)

    await act(() => {
      view = create(<RegisterScreen {...screenProps} />)
    })
  })

  afterEach(async () => {
    await act(() => view.unmount())
  })

  const enterCredentials = async (password: string, displayName = ' ') => {
    const [usernameInput, passwordInput, displayNameInput] =
      view.root.findAllByType(TextInput)
    await act(() => {
      usernameInput.props.onChangeText(' quest-keeper ')
      passwordInput.props.onChangeText(password)
      displayNameInput.props.onChangeText(displayName)
    })
  }

  const submit = async () => {
    await act(async () => {
      await view.root.findAllByType(Button)[0].props.onPress()
    })
  }

  it('trims the username, omits a blank display name, and keeps the password unchanged', async () => {
    await enterCredentials(' passphrase ')
    await submit()

    expect(store.register).toHaveBeenCalledWith({
      username: 'quest-keeper',
      password: ' passphrase ',
    })
  })

  it('displays a password error without sending an invalid registration', async () => {
    await enterCredentials('short')
    await submit()

    expect(store.register).not.toHaveBeenCalled()
    expect(
      view.root.findAllByType(Typography).map(node => node.props.children)
    ).toContain('Enter a password of 8–1024 characters.')
  })

  it('displays the API field error for a rejected display name', async () => {
    store.register.mockRejectedValueOnce(
      createAuthError({
        message: 'Enter a valid display name.',
        field: 'displayName',
      })
    )
    await enterCredentials('passphrase', ' Quest Keeper ')
    await submit()

    expect(store.register).toHaveBeenCalledWith({
      username: 'quest-keeper',
      password: 'passphrase',
      displayName: 'Quest Keeper',
    })
    expect(
      view.root.findAllByType(Typography).map(node => node.props.children)
    ).toContain('Enter a valid display name.')
  })

  it('retries opening the session without resubmitting credentials', async () => {
    store.register.mockImplementationOnce(async () => {
      store.canRetryOpenSession = true
      throw createAuthError({
        message: "Couldn't load your account. Try again.",
      })
    })
    await enterCredentials('passphrase')
    await submit()

    expect(view.root.findAllByType(TextInput)).toHaveLength(0)
    const [retry, cancel] = view.root.findAllByType(Button)
    expect(retry.props.children).toBe('Retry')
    expect(cancel.props.children).toBe('Cancel')

    await act(async () => {
      await retry.props.onPress()
    })

    expect(store.retryOpenSession).toHaveBeenCalledTimes(1)
    expect(store.register).toHaveBeenCalledTimes(1)
  })

  it('does not submit again while a registration is in progress', async () => {
    store.register.mockImplementation(async () => {
      store.isBusy = true
    })
    await enterCredentials('passphrase')
    await submit()
    await submit()

    expect(store.register).toHaveBeenCalledTimes(1)
  })
})
