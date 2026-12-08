/**
 * One reader for every API failure shape the backend emits:
 *   - `{ errors: { field: [message] } }` — 422 from Rhino's resource controller
 *     and from the app's custom controllers (identical shape on purpose)
 *   - `{ message: "..." }` — 401 / 403 / 404 / 409
 *
 * Pages call this instead of parsing responses themselves, so an endpoint that
 * changes its error body only has one place to update.
 */
type ErrorPayload = {
  errors?: Record<string, unknown>
  message?: string
}

export function formatApiError(error: unknown, fallback = 'Something went wrong.'): string {
  const data = (error as { response?: { data?: ErrorPayload } } | undefined)?.response?.data

  if (data?.errors && typeof data.errors === 'object') {
    const messages = Object.values(data.errors).flatMap((value) =>
      Array.isArray(value) ? value : [value],
    )
    const first = messages.find((value) => typeof value === 'string' && value.length > 0)
    if (typeof first === 'string') return first
  }

  if (typeof data?.message === 'string' && data.message.length > 0) return data.message
  if (error instanceof Error && error.message) return error.message

  return fallback
}
