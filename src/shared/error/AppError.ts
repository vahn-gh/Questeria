import type { ErrorSlug } from './ErrorSlug'

export class AppError extends Error {
  constructor(
    readonly slug: ErrorSlug,
    readonly status?: number
  ) {
    super(slug)
  }
}
