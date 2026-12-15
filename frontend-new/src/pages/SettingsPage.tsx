import { Box, List, ListItemButton, ListItemIcon, ListItemText, Stack, Tab, Tabs } from '@mui/material'
import { LockOutlined, PaletteOutlined, PersonOutlineRounded, ViewKanbanOutlined } from '@mui/icons-material'
import type { ReactNode } from 'react'
import { Link as RouterLink, Navigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { AppearanceSettings } from '@/components/settings/AppearanceSettings'
import { DoneColumnsSettings } from '@/components/settings/DoneColumnsSettings'
import { ProfileSettings } from '@/components/settings/ProfileSettings'
import { SecuritySettings } from '@/components/settings/SecuritySettings'

const SECTIONS: { key: string; label: string; icon: ReactNode; render: () => ReactNode }[] = [
  { key: 'profile', label: 'Profile', icon: <PersonOutlineRounded fontSize="small" />, render: () => <ProfileSettings /> },
  { key: 'appearance', label: 'Appearance', icon: <PaletteOutlined fontSize="small" />, render: () => <AppearanceSettings /> },
  { key: 'security', label: 'Security', icon: <LockOutlined fontSize="small" />, render: () => <SecuritySettings /> },
  { key: 'boards', label: 'Boards', icon: <ViewKanbanOutlined fontSize="small" />, render: () => <DoneColumnsSettings /> },
]

export function SettingsPage() {
  const { section } = useParams()
  const active = SECTIONS.find((entry) => entry.key === section)

  if (!active) {
    return <Navigate to="/settings/profile" replace />
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 1100, mx: 'auto' }}>
      <PageHeader compact title="Settings" description="Your account and how the app looks and behaves for you." />

      <Tabs
        value={active.key}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ display: { md: 'none' }, borderBottom: 1, borderColor: 'divider' }}
      >
        {SECTIONS.map((entry) => (
          <Tab key={entry.key} value={entry.key} label={entry.label} component={RouterLink} to={`/settings/${entry.key}`} />
        ))}
      </Tabs>

      <Stack direction="row" spacing={4} useFlexGap sx={{ alignItems: 'flex-start' }}>
        <List
          component="nav"
          aria-label="Settings sections"
          dense
          sx={{ display: { xs: 'none', md: 'block' }, width: 220, flexShrink: 0, position: 'sticky', top: 80, p: 0 }}
        >
          {SECTIONS.map((entry) => (
            <ListItemButton
              key={entry.key}
              component={RouterLink}
              to={`/settings/${entry.key}`}
              selected={entry.key === active.key}
              sx={{ borderRadius: '8px', mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 34 }}>{entry.icon}</ListItemIcon>
              <ListItemText primary={entry.label} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
          ))}
        </List>
        <Box sx={{ flex: 1, minWidth: 0 }}>{active.render()}</Box>
      </Stack>
    </Stack>
  )
}
