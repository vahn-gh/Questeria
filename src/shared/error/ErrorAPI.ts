import { AxiosError, isAxiosError } from 'axios'

import { Toast } from 'shared/components/Toast'

import { ERROR_MESSAGES } from './constants'
import {
  SERVER_ERROR_STATUS,
  SERVER_ERRORS,
  ServerError,
  ServerErrorMessage,
  ServerErrorResponse,
} from './ServerError'

export type InputErrorType = unknown

export interface ParsedError {
  isParsedError: true
  name?: ServerError
  message: string
  status?: number
}

interface ErrorParseOptions {
  fallbackMessage?: string
}

const serverErrorMessages: readonly unknown[] =
  Object.values(ServerErrorMessage)

const isParsedError = (error: InputErrorType): error is ParsedError =>
  typeof error === 'object' &&
  error !== null &&
  'isParsedError' in error &&
  error.isParsedError === true &&
  'message' in error &&
  typeof error.message === 'string'

const isServerErrorValid = (data: unknown): data is ServerErrorResponse =>
  typeof data === 'object' &&
  data !== null &&
  'name' in data &&
  SERVER_ERRORS.includes(data.name)

const parseServerError = (error: AxiosError): ServerError => {
  if (!error.response) {
    return error.code === AxiosError.ECONNABORTED ||
      error.code === AxiosError.ETIMEDOUT
      ? ServerError.Timeout
      : ServerError.Network
  }

  if (error.response.status >= SERVER_ERROR_STATUS) {
    return ServerError.Server
  }

  return ServerError.Unknown
}

export class ErrorAPI {
  static parse = ErrorAPI.parseError

  static show(error: InputErrorType, options?: ErrorParseOptions) {
    const { message } = ErrorAPI.parseError(error, options)

    Toast.showInfo(message)

    console.error(message)
  }

  static log(error: InputErrorType) {
    const { message } = ErrorAPI.parseError(error)

    console.warn(message)
  }

  private static parseError(
    error: InputErrorType,
    options?: ErrorParseOptions
  ): ParsedError {
    if (isParsedError(error)) {
      return error
    }

    const fallbackMessage =
      options?.fallbackMessage || ERROR_MESSAGES.DEFAULT_MESSAGE

    if (isAxiosError(error)) {
      const body: unknown = error.response?.data
      const serverError = isServerErrorValid(body) ? body : undefined
      // TODO: Have the backend return stable error slugs and map them to messages instead of matching detail text.
      // TODO: Have the backend return stable error slugs and map them to messages instead of matching detail text.
      const detail =
        typeof body === 'object' && body !== null && 'detail' in body
          ? body.detail
          : serverError?.message

      return {
        isParsedError: true,
        name: serverError?.name ?? parseServerError(error),
        status: error.response?.status,
        message:
          typeof detail === 'string' && serverErrorMessages.includes(detail)
            ? detail
            : fallbackMessage,
      }
    }

    return {
      isParsedError: true,
      message: typeof error === 'string' ? error : fallbackMessage,
    }
  }
}
