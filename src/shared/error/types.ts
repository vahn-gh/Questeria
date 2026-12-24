import type { ErrorSlug } from './ErrorSlug'

export interface ParsedError {
  slug: ErrorSlug
  message: string
  status?: number
}
