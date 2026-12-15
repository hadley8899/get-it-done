import { Paper, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

/** One titled block within a settings section. */
export function SettingsPanel({ title, description, action, children }: { title: string; description?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: '12px', p: { xs: 2, md: 2.5 } }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Stack spacing={0.25}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{title}</Typography>
            {description ? <Typography variant="body2" color="text.secondary">{description}</Typography> : null}
          </Stack>
          {action}
        </Stack>
        {children}
      </Stack>
    </Paper>
  )
}

/** A label and description on the left with a control on the right, stacking on small screens. */
export function SettingRow({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 3 }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
      <Stack spacing={0.25} sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
        {description ? <Typography variant="caption" color="text.secondary">{description}</Typography> : null}
      </Stack>
      {children}
    </Stack>
  )
}
