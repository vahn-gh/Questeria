export function isSessionStorageError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'SESSION_STORAGE'
  )
}
