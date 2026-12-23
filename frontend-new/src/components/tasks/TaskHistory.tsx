import { Button, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { formatRelative } from '@/components/tasks/formatRelative'
import { fetchTaskActivity } from '@/services/taskService'
import { TASK_LINK_LABELS, type TaskActivity } from '@/types/task'

function describe({ action, details }: TaskActivity) {
  const to = details?.to
  switch (action) {
    case 'created': return 'created this task'
    case 'moved': return `moved it from ${details?.from ?? '?'} to ${to ?? '?'}`
    case 'assigned': return to ? `assigned it to ${to}` : 'unassigned it'
    case 'name': return `renamed it to "${to}"`
    case 'description': return 'edited the description'
    case 'priority': return `set priority to ${to}`
    case 'points': return to ? `set story points to ${to}` : 'cleared story points'
    case 'due_date': return to ? `set the due date to ${to}` : 'cleared the due date'
    case 'recurrence': return to ? `set it to repeat ${to}` : 'stopped it repeating'
    case 'labels': return to ? `set labels to ${to}` : 'removed all labels'
    case 'checklist_added': return `added "${to}" to the checklist`
    case 'checklist_done': return `ticked "${to}"`
    case 'checklist_reopened': return `unticked "${to}"`
    case 'checklist_removed': return `removed "${to}" from the checklist`
    case 'linked': return `linked it: ${details?.type ? TASK_LINK_LABELS[details.type].toLowerCase() : ''} ${to ?? ''}`
    case 'unlinked': return 'removed a link'
    case 'archived': return 'archived it'
    case 'restored': return 'restored it'
    default: return action
  }
}

/** Loaded only when opened; `version` reloads it after the task changes. */
export function TaskHistory({ taskUuid, version }: { taskUuid: string; version: string }) {
  const [open, setOpen] = useState(false)
  const [entries, setEntries] = useState<TaskActivity[] | null>(null)

  useEffect(() => {
    if (!open) return
    let current = true
    void fetchTaskActivity(taskUuid)
      .then((data) => current && setEntries(data))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [open, taskUuid, version])

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Button size="small" color="inherit" onClick={() => setOpen((value) => !value)}>
        {open ? 'Hide history' : 'Show history'}
      </Button>
      {open ? (
        entries === null ? (
          <Typography variant="body2" color="text.secondary">Loading…</Typography>
        ) : entries.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No history yet. It starts from today's changes.</Typography>
        ) : (
          entries.map((entry) => (
            <Typography key={entry.id} variant="body2" color="text.secondary" title={new Date(entry.created_at).toLocaleString()}>
              <b>{entry.user ?? 'Someone'}</b> {describe(entry)} · {formatRelative(entry.created_at)}
            </Typography>
          ))
        )
      ) : null}
    </Stack>
  )
}
