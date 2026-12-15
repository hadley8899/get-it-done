import { Box, InputAdornment, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material'
import { useState, type ReactNode } from 'react'
import { UserAvatar } from '@/components/UserAvatar'
import { formatRelative } from '@/components/tasks/formatRelative'
import type { TaskFieldPatch } from '@/hooks/useTaskDetails'
import type { BoardList } from '@/types/board'
import type { TaskDetails } from '@/types/task'
import type { WorkspaceMember } from '@/types/workspace'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', minHeight: 40, gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Box>
  )
}

const quietSelectSx = {
  width: '100%',
  borderRadius: '8px',
  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
  '&:hover': { bgcolor: 'action.hover' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
  '& .MuiSelect-select': { py: 0.75, pl: 1, display: 'flex', alignItems: 'center', gap: 1 },
} as const

function HoursField({ value, onSave }: { value: number | null | undefined; onSave: (hours: number | null) => void }) {
  const [draft, setDraft] = useState(value ? String(value) : '')
  const [syncedValue, setSyncedValue] = useState(value)

  if (value !== syncedValue) {
    setSyncedValue(value)
    setDraft(value ? String(value) : '')
  }

  const commit = () => {
    const trimmed = draft.trim()
    const next = trimmed === '' ? null : Number(trimmed)
    if (next !== null && (Number.isNaN(next) || next < 0)) {
      setDraft(value ? String(value) : '')
      return
    }
    if ((next ?? 0) !== (value ?? 0)) onSave(next)
  }

  return (
    <TextField
      size="small"
      value={draft}
      placeholder="None"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') (event.target as HTMLElement).blur()
      }}
      slotProps={{
        htmlInput: { inputMode: 'decimal', 'aria-label': 'Hours worked' },
        input: {
          endAdornment: <InputAdornment position="end">h</InputAdornment>,
          sx: { borderRadius: '8px', '& fieldset': { borderColor: 'transparent' }, '&:hover': { bgcolor: 'action.hover' } },
        },
      }}
      sx={{ width: '100%' }}
    />
  )
}

export function TaskSidePanel({
  task,
  lists,
  members,
  onSave,
}: {
  task: TaskDetails
  lists: BoardList[]
  members: WorkspaceMember[]
  onSave: (patch: TaskFieldPatch) => void
}) {
  const people = members.map((member) => member.user)
  if (task.assigned_to && !people.some((person) => person.uuid === task.assigned_to?.uuid)) {
    people.unshift(task.assigned_to)
  }
  const statusOptions = lists.length ? lists : [{ uuid: task.board_list, name: task.list_name, position: 0, tasks: [] }]

  return (
    <Stack spacing={2}>
      <Select
        value={task.board_list}
        onChange={(event) => onSave({ board_list: event.target.value })}
        size="small"
        inputProps={{ 'aria-label': 'Status' }}
        sx={{
          alignSelf: 'flex-start',
          minWidth: 160,
          borderRadius: '8px',
          fontWeight: 700,
          fontSize: 14,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          '& .MuiOutlinedInput-notchedOutline': { border: 0 },
          '& .MuiSelect-icon': { color: 'primary.contrastText' },
          '& .MuiSelect-select': { py: 0.75 },
        }}
      >
        {statusOptions.map((list) => (
          <MenuItem key={list.uuid} value={list.uuid}>{list.name}</MenuItem>
        ))}
      </Select>

      <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
          Details
        </Typography>
        <Stack sx={{ px: 2, py: 1 }}>
          <Field label="Assignee">
            <Select
              value={task.assigned_to?.uuid ?? ''}
              displayEmpty
              size="small"
              onChange={(event) => onSave({ assigned_to: event.target.value || null })}
              inputProps={{ 'aria-label': 'Assignee' }}
              sx={quietSelectSx}
              renderValue={(selected) => {
                const person = people.find((entry) => entry.uuid === selected)
                return (
                  <>
                    <UserAvatar user={person ?? null} size={24} showTooltip={false} />
                    <Typography variant="body2" noWrap color={person ? 'text.primary' : 'text.secondary'}>
                      {person?.name ?? 'Unassigned'}
                    </Typography>
                  </>
                )
              }}
            >
              <MenuItem value="">
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <UserAvatar user={null} size={24} showTooltip={false} />
                  <span>Unassigned</span>
                </Stack>
              </MenuItem>
              {people.map((person) => (
                <MenuItem key={person.uuid} value={person.uuid}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <UserAvatar user={person} size={24} showTooltip={false} />
                    <span>{person.name}</span>
                  </Stack>
                </MenuItem>
              ))}
            </Select>
          </Field>
          <Field label="Reporter">
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', pl: 1 }}>
              <UserAvatar user={task.user} size={24} showTooltip={false} />
              <Typography variant="body2" noWrap>{task.user?.name ?? 'Unknown'}</Typography>
            </Stack>
          </Field>
          <Field label="Hours worked">
            <HoursField value={task.hours_worked} onSave={(hours) => onSave({ hours_worked: hours })} />
          </Field>
        </Stack>
      </Paper>

      <Stack spacing={0.25} sx={{ px: 0.5 }}>
        <Typography variant="caption" color="text.secondary" title={new Date(task.created_at).toLocaleString()}>
          Created {formatRelative(task.created_at)}
        </Typography>
        <Typography variant="caption" color="text.secondary" title={new Date(task.updated_at).toLocaleString()}>
          Updated {formatRelative(task.updated_at)}
        </Typography>
      </Stack>
    </Stack>
  )
}
