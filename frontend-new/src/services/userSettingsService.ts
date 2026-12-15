 import { api } from '@/api/api'
import type { LoggedInUser, UserPreferences, UserSession } from '@/types/auth'

export const updateCurrentUser = async (payload: { name: string; email: string; avatar?: File | null }) => {
  const formData = new FormData()
  formData.append('name', payload.name)
  formData.append('email', payload.email)

  if (payload.avatar) {
    formData.append('avatar', payload.avatar)
  }

  const { data } = await api.post<{ success: boolean }>('user/update', formData)
  return data
}

export const changeCurrentUserPassword = async (payload: {
  current_password: string
  new_password: string
  new_password_repeat: string
}) => {
  const { data } = await api.post<{ success: boolean }>('user/change-password', payload)
  return data
}


export type PreferencesUpdate = Partial<UserPreferences> & { timezone?: string | null }

/** Saves only the fields given; returns the updated user. */
export const saveUserPreferences = async (payload: PreferencesUpdate) => {
  const { data } = await api.post<{ data: LoggedInUser }>('user/preferences', payload)
  return data.data
}

export const fetchUserSessions = async () => {
  const { data } = await api.get<{ data: UserSession[] }>('user/sessions')
  return data.data
}

export const revokeUserSession = async (id: string) => {
  await api.delete(`user/sessions/${encodeURIComponent(id)}`)
}

export const revokeOtherUserSessions = async () => {
  const { data } = await api.post<{ revoked: number }>('user/sessions/revoke-others')
  return data.revoked
}
