import { Button, IconButton, Link, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { CloseRounded } from '@mui/icons-material'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { TASK_LINK_LABELS, type TaskLink, type TaskLinkType } from '@/types/task'

export function TaskLinks({
  links,
  onAdd,
  onRemove,
}: {
  links: TaskLink[]
  onAdd: (reference: string, type: TaskLinkType) => Promise<void>
  onRemove: (link: TaskLink) => Promise<void>
}) {
  const [type, setType] = useState<TaskLinkType>('blocked_by')
  const [reference, setReference] = useState('')
  const [adding, setAdding] = useState(false)

  const add = async () => {
    if (!reference.trim() || adding) return
    setAdding(true)
    try {
      await onAdd(reference.trim(), type)
      setReference('')
    } catch {
      // The API client shows why the link was refused.
    } finally {
      setAdding(false)
    }
  }

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Linked tasks</Typography>
      {links.map((link) => (
        <Stack key={link.uuid} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary" sx={{ width: 80, flexShrink: 0, fontWeight: 700 }}>
            {TASK_LINK_LABELS[link.type]}
          </Typography>
          <Link component={RouterLink} to={`/tasks/${link.task.reference}`} underline="hover" variant="body2" noWrap sx={{ flex: 1, minWidth: 0, textDecoration: link.task.is_done ? 'line-through' : undefined }}>
            {link.task.reference} {link.task.name}
          </Link>
          <Typography variant="caption" color="text.secondary">{link.task.list_name}</Typography>
          <IconButton size="small" aria-label={`Remove link to ${link.task.reference}`} onClick={() => void onRemove(link).catch(() => undefined)}>
            <CloseRounded sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
      ))}
      <Stack direction="row" spacing={1}>
        <TextField select size="small" value={type} onChange={(event) => setType(event.target.value as TaskLinkType)} slotProps={{ htmlInput: { 'aria-label': 'Link type' } }} sx={{ width: 140 }}>
          {(Object.keys(TASK_LINK_LABELS) as TaskLinkType[]).map((key) => (
            <MenuItem key={key} value={key}>{TASK_LINK_LABELS[key]}</MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          placeholder="Task reference, e.g. ACME-42"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void add()
            }
          }}
          slotProps={{ htmlInput: { 'aria-label': 'Task reference' } }}
          sx={{ flex: 1 }}
        />
        <Button variant="outlined" size="small" disabled={!reference.trim() || adding} onClick={() => void add()}>Link</Button>
      </Stack>
    </Stack>
  )
}
