import { Stack, Switch, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { DarkModeOutlined, LightModeOutlined, SettingsBrightnessOutlined } from '@mui/icons-material'
import { SettingRow, SettingsPanel } from '@/components/settings/SettingsPanel'
import { usePreferences } from '@/hooks/usePreferences'
import { useColorMode } from '@/theme/colorMode'
import type { Density, LandingPage, ThemePreference } from '@/types/auth'

const toggleSx = { '& .MuiToggleButton-root': { px: 1.5, gap: 0.75, textTransform: 'none', fontWeight: 600 } }

export function AppearanceSettings() {
  const { preferences, save } = usePreferences()
  const { preference: theme, setPreference: setTheme } = useColorMode()

  const update = (change: Parameters<typeof save>[0]) => {
    void save(change).catch(() => undefined)
  }

  return (
    <Stack spacing={2.5}>
      <SettingsPanel title="Appearance" description="Changes apply straight away and follow you to other devices.">
        <SettingRow label="Theme" description="System follows your device's light or dark setting.">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={theme}
            onChange={(_, value: ThemePreference | null) => {
              if (!value) return
              setTheme(value)
              update({ theme: value })
            }}
            sx={toggleSx}
          >
            <ToggleButton value="system"><SettingsBrightnessOutlined fontSize="small" />System</ToggleButton>
            <ToggleButton value="light"><LightModeOutlined fontSize="small" />Light</ToggleButton>
            <ToggleButton value="dark"><DarkModeOutlined fontSize="small" />Dark</ToggleButton>
          </ToggleButtonGroup>
        </SettingRow>
        <SettingRow label="Board cards" description="Compact fits more tasks on screen: tighter cards and two-line titles.">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={preferences.density}
            onChange={(_, value: Density | null) => value && update({ density: value })}
            sx={toggleSx}
          >
            <ToggleButton value="comfortable">Comfortable</ToggleButton>
            <ToggleButton value="compact">Compact</ToggleButton>
          </ToggleButtonGroup>
        </SettingRow>
      </SettingsPanel>
      <SettingsPanel title="Notifications" description="You are told when someone else assigns you a task or comments on one of yours.">
        <SettingRow label="Email me too" description="In-app notifications stay on either way.">
          <Switch
            checked={preferences.email_notifications}
            onChange={(event) => update({ email_notifications: event.target.checked })}
            slotProps={{ input: { 'aria-label': 'Email notifications' } }}
          />
        </SettingRow>
      </SettingsPanel>
      <SettingsPanel title="Start page" description="Where you land after signing in or opening the app.">
        <SettingRow label="Open the app on">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={preferences.landing_page}
            onChange={(_, value: LandingPage | null) => value && update({ landing_page: value })}
            sx={toggleSx}
          >
            <ToggleButton value="dashboard">Dashboard</ToggleButton>
            <ToggleButton value="last_board">Last board I opened</ToggleButton>
          </ToggleButtonGroup>
        </SettingRow>
      </SettingsPanel>
    </Stack>
  )
}
