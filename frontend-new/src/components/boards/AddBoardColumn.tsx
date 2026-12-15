import { Box, Button, Stack, TextField } from '@mui/material'
import { AddRounded } from '@mui/icons-material'
import { useState } from 'react'

/**
 * Ghost column at the end of the board for adding a new column inline.
 */
export function AddBoardColumn({ translucent, onCreate }: { translucent: boolean; onCreate: (name: string) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed || saving) return
    setSaving(true)
    try {
      await onCreate(trimmed)
      setName('')
      setOpen(false)
    } catch {
      // The board shows the error; keep the name so it can be retried.
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box
      sx={{
        width: 288,
        flexShrink: 0,
        borderRadius: '12px',
        p: 1,
        bgcolor: (theme) => translucent
          ? (theme.palette.mode === 'dark' ? 'rgba(16, 22, 31, 0.6)' : 'rgba(241, 242, 244, 0.7)')
          : 'transparent',
      }}
    >
      {open ? (
        <Stack spacing={1}>
          <TextField
            autoFocus
            size="small"
            placeholder="Column name"
            value={name}
            disabled={saving}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit()
              if (event.key === 'Escape') {
                setOpen(false)
                setName('')
              }
            }}
            slotProps={{ input: { sx: { bgcolor: 'background.paper' } } }}
          />
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="contained" disabled={!name.trim() || saving} onClick={() => void submit()}>
              {saving ? 'Adding…' : 'Add column'}
            </Button>
            <Button size="small" onClick={() => { setOpen(false); setName('') }}>Cancel</Button>
          </Stack>
        </Stack>
      ) : (
        <Button
          fullWidth
          startIcon={<AddRounded />}
          onClick={() => setOpen(true)}
          sx={{ justifyContent: 'flex-start', color: 'text.secondary', bgcolor: translucent ? undefined : 'action.hover' }}
        >
          Add column
        </Button>
      )}
    </Box>
  )
}
