import { AxiosError, isAxiosError } from 'axios'

import { Toast } from 'shared/components/Toast'

import { ERROR_MESSAGES } from './constants'
import { ErrorSlug } from './ErrorSlug'
import type { ParsedError } from './types'

export class ErrorAPI {
  static parse(error: unknown): ParsedError {
    if (isAxiosError<{ slug?: unknown }>(error)) {
      if (error.response) {
        const { data, status } = error.response

        return ErrorAPI.createParsedError(data?.slug, status)
      }

      const timedOut =
        error.code === AxiosError.ECONNABORTED ||
        error.code === AxiosError.ETIMEDOUT

      return ErrorAPI.createParsedError(
        timedOut ? ErrorSlug.Timeout : ErrorSlug.Network
      )
    }

    if (typeof error === 'object' && error !== null) {
      if ('slug' in error) {
        const status =
          'status' in error && typeof error.status === 'number'
            ? error.status
            : undefined

        return ErrorAPI.createParsedError(error.slug, status)
      }

      if ('code' in error) {
        return ErrorAPI.createParsedError(error.code)
      }
    }

    return ErrorAPI.createParsedError(ErrorSlug.Unknown)
  }

  static show(error: unknown) {
    const { message } = ErrorAPI.parse(error)

    Toast.showInfo(message)
    console.error(message)
  }

  static log(error: unknown) {
    const { message } = ErrorAPI.parse(error)

    console.warn(message)
  }

  private static createParsedError(
    value: unknown,
    status?: number
  ): ParsedError {
    const slug = ErrorAPI.isSlug(value) ? value : ErrorSlug.Unknown

    return { slug, message: ERROR_MESSAGES[slug], status }
  }

  private static isSlug(value: unknown): value is ErrorSlug {
    return typeof value === 'string' && Object.hasOwn(ERROR_MESSAGES, value)
  }
}
