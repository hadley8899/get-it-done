export type ThemePreference = 'system' | 'light' | 'dark'
export type Density = 'comfortable' | 'compact'
export type LandingPage = 'dashboard' | 'last_board'

export type UserPreferences = {
  theme: ThemePreference
  density: Density
  landing_page: LandingPage
  /** Board list names containing one of these count as finished in My work. */
  done_words: string[]
  /** Days a task stays in a done column on the board before it is hidden; 0 never hides. */
  hide_done_after_days: number
  email_notifications: boolean
}

export type UserSession = {
  id: string
  /** The browser's user agent, or "Unknown device" for sessions from before this was recorded. */
  name: string
  created_at: string | null
  expires_at: string | null
  is_current: boolean
}

export type LoggedInUser = {
  uuid: string
  timezone?: string | null
  preferences?: UserPreferences
  avatar: string
  created_at: string
  email: string
  is_verified: boolean
  must_change_password: boolean
  name: string
  permissions: string[]
}

export type LoginResponse = { token: string } | { requires_two_factor: true }

export type RegisterResponse = {
  success: boolean
  data: {
    token: string
    user: {
      uuid: string
      name: string
      email: string
      avatar: string | null
      is_verified: boolean
    }
  }
}

export type UserDetailsResponse = {
  data: LoggedInUser
}

export type ForgotPasswordResponse = {
  success: boolean
}

