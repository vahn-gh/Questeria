import React from 'react'

import { Modal, Text } from 'react-native'

import { RootNavigator } from 'shared/navigation/RootNavigator'

import { ErrorAPI } from './ErrorAPI'

// oxlint-disable-next-line typescript/no-empty-object-type
interface Props {}
interface State {
  message?: string
}

export class ApplicationErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {}
  }

  componentDidUpdate() {
    return true
  }

  componentDidCatch(error: Error) {
    const parsedError = ErrorAPI.parse(error)
    ErrorAPI.log(parsedError)
    this.setState({ message: parsedError.message })
  }

  render() {
    return (
      <>
        <RootNavigator />

        <Modal visible={this.state.message !== undefined}>
          <Text>{this.state.message}</Text>
        </Modal>
      </>
    )
  }
}
