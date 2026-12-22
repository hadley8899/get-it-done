import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { UNAUTHORIZED_EVENT } from '@/api/api'
import { AuthContext } from '@/auth/AuthContext'
import { useColorMode } from '@/theme/colorMode'
import {
  clearStoredToken,
  clearStoredUser,
  getStoredToken,
  getStoredUser,
  login as loginRequest,
  logout as logoutRequest,
  me,
  register as registerRequest,
  setStoredToken,
  setStoredUser,
} from '@/services/authService'
import { notifyError, notifySuccess } from '@/services/toastService'

const AUTH_EXPIRED_FLAG_KEY = 'authExpiredInFlight'

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState(() => getStoredUser())
  const [isInitializing, setIsInitializing] = useState(true)
  const { setPreference: setThemePreference } = useColorMode()

  const clearSession = useCallback(async (options?: { skipRequest?: boolean }) => {
    if (!options?.skipRequest && token) {
      try {
        await logoutRequest()
      } catch {
        // best effort
      }
    }

    clearStoredToken()
    clearStoredUser()
    sessionStorage.removeItem(AUTH_EXPIRED_FLAG_KEY)
    setToken(null)
    setUser(null)
  }, [token])

  const refreshUser = useCallback(async () => {
    if (!getStoredToken()) {
      return null
    }

    const currentUser = await me()
    setStoredUser(currentUser)
    setUser(currentUser)
    if (currentUser.preferences?.theme) {
      setThemePreference(currentUser.preferences.theme)
    }
    return currentUser
  }, [setThemePreference])

  const login = useCallback(async (email: string, password: string, code?: string) => {
    sessionStorage.removeItem(AUTH_EXPIRED_FLAG_KEY)
    const response = await loginRequest(email, password, code)
    if ('requires_two_factor' in response) return 'two-factor-required' as const
    setStoredToken(response.token)
    setToken(response.token)
    await refreshUser()
    notifySuccess('Logged in successfully.')
    return 'authenticated' as const
  }, [refreshUser])

  const register = useCallback(async (name: string, email: string, password: string, confirmPassword: string) => {
    sessionStorage.removeItem(AUTH_EXPIRED_FLAG_KEY)
    const response = await registerRequest(name, email, password, confirmPassword)
    setStoredToken(response.data.token)
    setToken(response.data.token)
    await refreshUser()
    notifySuccess('Account created successfully.')
  }, [refreshUser])

  const logout = useCallback(async (options?: { skipRequest?: boolean }) => {
    await clearSession(options)
  }, [clearSession])

  useEffect(() => {
    const handleUnauthorized = () => {
      void clearSession({ skipRequest: true })
      notifyError('Your session has expired. Please log in again.')
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [clearSession])

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      if (!token) {
        setIsInitializing(false)
        return
      }

      try {
        await refreshUser()
      } catch {
        await clearSession({ skipRequest: true })
      } finally {
        if (isMounted) {
          setIsInitializing(false)
        }
      }
    }

    void bootstrap()

    return () => {
      isMounted = false
    }
  }, [clearSession, refreshUser, token])

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(token),
      isInitializing,
      token,
      user,
      login,
      register,
      logout,
      refreshUser,
    }),
    [isInitializing, login, logout, refreshUser, register, token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
