import { api } from '@/api/api'

export type FeedbackKind = 'problem' | 'idea' | 'other'

export async function sendFeedback(kind: FeedbackKind, message: string): Promise<void> {
  await api.post('/feedback', {kind, message, page: window.location.pathname})
}
