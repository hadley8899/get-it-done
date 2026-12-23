import { useCallback } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { saveUserPreferences, type PreferencesUpdate } from '@/services/userSettingsService'
import type { UserPreferences } from '@/types/auth'

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  density: 'comfortable',
  landing_page: 'dashboard',
  done_words: ['done', 'complete', 'completed', 'closed', 'shipped', 'released', 'archive', 'archived'],
  hide_done_after_days: 14,
  email_notifications: true,
}

/**
 * The signed-in user's preferences (with defaults) and a save function that
 * persists a partial update and refreshes the user.
 */
export function usePreferences() {
  const { user, refreshUser } = useAuth()
  const preferences: UserPreferences = { ...DEFAULT_PREFERENCES, ...user?.preferences }

  const save = useCallback(
    async (update: PreferencesUpdate) => {
      await saveUserPreferences(update)
      await refreshUser()
    },
    [refreshUser],
  )

  return { preferences, timezone: user?.timezone ?? null, save }
}
