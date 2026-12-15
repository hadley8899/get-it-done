import { InputBase } from '@mui/material'
import { useState } from 'react'

/**
 * Title that looks like a heading and becomes editable on click; saves on blur or Enter,
 * Escape reverts.
 */
export function TaskTitle({ value, onSave }: { value: string; onSave: (name: string) => void }) {
  const [draft, setDraft] = useState(value)
  const [syncedValue, setSyncedValue] = useState(value)

  if (value !== syncedValue) {
    setSyncedValue(value)
    setDraft(value)
  }

  const commit = () => {
    const trimmed = draft.trim()
    if (!trimmed) {
      setDraft(value)
      return
    }
    if (trimmed !== value) {
      onSave(trimmed)
    }
  }

  return (
    <InputBase
      value={draft}
      multiline
      fullWidth
      inputProps={{ 'aria-label': 'Task title', maxLength: 255 }}
      onChange={(event) => setDraft(event.target.value.replace(/\n/g, ''))}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          ;(event.target as HTMLElement).blur()
        }
        if (event.key === 'Escape') {
          event.stopPropagation()
          setDraft(value)
          requestAnimationFrame(() => (event.target as HTMLElement).blur())
        }
      }}
      sx={{
        fontSize: { xs: '1.35rem', md: '1.6rem' },
        fontWeight: 700,
        lineHeight: 1.3,
        px: 1,
        py: 0.5,
        mx: -1,
        borderRadius: '8px',
        transition: 'background-color 120ms ease, box-shadow 120ms ease',
        '&:hover': { bgcolor: 'action.hover' },
        '&.Mui-focused': { bgcolor: 'background.paper', boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}` },
      }}
    />
  )
}
