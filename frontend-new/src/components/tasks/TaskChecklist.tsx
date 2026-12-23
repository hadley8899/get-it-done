import { Box, Checkbox, IconButton, LinearProgress, Stack, TextField, Typography } from '@mui/material'
import { CloseRounded } from '@mui/icons-material'
import { useState } from 'react'
import type { ChecklistItem } from '@/types/task'

export function TaskChecklist({
  items,
  onAdd,
  onToggle,
  onRemove,
}: {
  items: ChecklistItem[]
  onAdd: (text: string) => Promise<void>
  onToggle: (item: ChecklistItem) => Promise<void>
  onRemove: (item: ChecklistItem) => Promise<void>
}) {
  const [draft, setDraft] = useState('')
  const [adding, setAdding] = useState(false)
  const done = items.filter((item) => item.is_done).length

  const add = async () => {
    const text = draft.trim()
    if (!text || adding) return
    setAdding(true)
    try {
      await onAdd(text)
      setDraft('')
    } catch {
      // Keep the text so it can be retried.
    } finally {
      setAdding(false)
    }
  }

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
        Checklist {items.length ? <Typography component="span" variant="body2" color="text.secondary">{done}/{items.length}</Typography> : null}
      </Typography>
      {items.length ? <LinearProgress variant="determinate" value={(done / items.length) * 100} sx={{ borderRadius: 2 }} /> : null}
      <Box>
        {items.map((item) => (
          <Stack key={item.uuid} direction="row" sx={{ alignItems: 'center' }}>
            <Checkbox size="small" checked={item.is_done} onChange={() => void onToggle(item).catch(() => undefined)} slotProps={{ input: { 'aria-label': item.text } }} />
            <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', textDecoration: item.is_done ? 'line-through' : 'none', color: item.is_done ? 'text.secondary' : 'text.primary' }}>
              {item.text}
            </Typography>
            <IconButton size="small" aria-label={`Remove ${item.text}`} onClick={() => void onRemove(item).catch(() => undefined)}>
              <CloseRounded sx={{ fontSize: 16 }} />
            </IconButton>
          </Stack>
        ))}
      </Box>
      <TextField
        size="small"
        placeholder="Add an item and press Enter"
        value={draft}
        disabled={adding}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            void add()
          }
        }}
        slotProps={{ htmlInput: { maxLength: 255, 'aria-label': 'New checklist item' } }}
      />
    </Stack>
  )
}
