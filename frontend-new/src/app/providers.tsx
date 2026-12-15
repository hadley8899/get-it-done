import { useCallback, useMemo, useState, useSyncExternalStore, type PropsWithChildren } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ToastProvider'
import { ColorModeContext } from '@/theme/colorMode'
import { createAppTheme } from '@/theme/theme'
import type { ThemePreference } from '@/types/auth'

const COLOR_MODE_STORAGE_KEY = 'themeMode'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function readStoredPreference(): ThemePreference {
  const stored = localStorage.getItem(COLOR_MODE_STORAGE_KEY)
  return stored === 'dark' || stored === 'light' || stored === 'system' ? stored : 'system'
}

function subscribeToSystemTheme(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function AppProviders({ children }: PropsWithChildren) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference)
  const systemIsDark = useSyncExternalStore(subscribeToSystemTheme, () => window.matchMedia(DARK_QUERY).matches)
  const mode = preference === 'system' ? (systemIsDark ? 'dark' : 'light') : preference

  const setPreference = useCallback((next: ThemePreference) => {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, next)
    setPreferenceState(next)
  }, [])

  const theme = useMemo(() => createAppTheme(mode), [mode])
  const colorMode = useMemo(
    () => ({
      mode,
      preference,
      setPreference,
      toggleMode: () => setPreference(mode === 'light' ? 'dark' : 'light'),
    }),
    [mode, preference, setPreference],
  )

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ColorModeContext.Provider>
  )
}
