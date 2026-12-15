import { createContext, useContext } from 'react'
import type { ThemePreference } from '@/types/auth'

export type ColorModeContextValue = {
  /** The mode actually shown: the preference, or the system's when it is "system". */
  mode: 'light' | 'dark'
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
  toggleMode: () => void
}

export const ColorModeContext = createContext<ColorModeContextValue>({
  mode: 'light',
  preference: 'system',
  setPreference: () => {},
  toggleMode: () => {},
})

export const useColorMode = () => useContext(ColorModeContext)
