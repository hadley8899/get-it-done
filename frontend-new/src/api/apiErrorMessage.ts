import { isAxiosError } from 'axios'

type ApiErrorBody = { message?: unknown; errors?: Record<string, unknown> }

function messageText(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

export function apiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (!isAxiosError<ApiErrorBody>(error)) return fallback

  const { response } = error
  if (!response) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The request took too long. Please try again.'
    }
    return 'Couldn’t connect to Get It Done. Check your connection and try again.'
  }

  const { status, data } = response
  if (status >= 500) return 'Get It Done couldn’t complete your request. Please try again in a moment.'
  if (status === 401 || status === 419) return 'Your session has expired. Please sign in again.'
  if (status === 404) return 'This item is unavailable. It may have been moved or deleted, or you may no longer have access.'
  if (status === 413) return 'This upload is too large. Choose a smaller file and try again.'
  if (status === 429) return 'Too many attempts. Wait a moment and try again.'

  const message = messageText(data?.message)
  if (status === 422 && message === 'Credentials are incorrect') {
    return 'The email or password is incorrect. Check your details and try again.'
  }
  if (status === 422 && (!message || /\(and \d+ more errors?\)$/.test(message))) {
    const firstError = Object.values(data?.errors ?? {}).flat().map(messageText).find(Boolean)
    if (firstError) return firstError
  }
  if (status === 403 && (!message || message === 'This action is unauthorized.' || message === 'Forbidden')) {
    return 'You don’t have permission to do this.'
  }

  return message || fallback
}
