import { Box, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { UserAvatar } from '@/components/UserAvatar'
import { TaskLabels } from '@/components/tasks/TaskLabels'
import { TaskPriorityBadge } from '@/components/tasks/TaskPriorityBadge'
import { formatRelative } from '@/components/tasks/formatRelative'
import type { TaskFieldPatch } from '@/hooks/useTaskDetails'
import type { BoardList } from '@/types/board'
import {
  DEFAULT_TASK_PRIORITY,
  STORY_POINT_VALUES,
  TASK_PRIORITIES,
  TASK_RECURRENCE_LABELS,
  TASK_RECURRENCES,
  type Label,
  type TaskDetails,
  type TaskPriority,
  type TaskRecurrence,
} from '@/types/task'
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

export function TaskSidePanel({
  task,
  lists,
  members,
  onSave,
  onLabels,
  saving,
}: {
  onLabels: (labels: Label[]) => Promise<void>
  task: TaskDetails
  lists: BoardList[]
  members: WorkspaceMember[]
  onSave: (patch: TaskFieldPatch) => void
  saving: boolean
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
          <Field label="Priority">
            <Select
              value={task.priority ?? DEFAULT_TASK_PRIORITY}
              size="small"
              disabled={saving}
              inputProps={{ 'aria-label': 'Priority' }}
              onChange={(event) => {
                const priority = event.target.value as TaskPriority
                if (priority !== (task.priority ?? DEFAULT_TASK_PRIORITY)) onSave({ priority })
              }}
              renderValue={(value) => <TaskPriorityBadge priority={value} />}
              sx={quietSelectSx}
            >
              {TASK_PRIORITIES.map((priority) => (
                <MenuItem key={priority} value={priority}><TaskPriorityBadge priority={priority} /></MenuItem>
              ))}
            </Select>
          </Field>
          <Field label="Story points">
            <Select
              value={task.points ? String(task.points) : ''}
              onChange={(event) => {
                const next = event.target.value === '' ? null : Number(event.target.value)
                if (next !== (task.points ?? null)) onSave({ points: next })
              }}
              size="small"
              displayEmpty
              inputProps={{ 'aria-label': 'Story points' }}
              renderValue={(value) =>
                value === '' ? (
                  <Typography variant="body2" color="text.secondary">None</Typography>
                ) : (
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{value}</Typography>
                )
              }
              sx={quietSelectSx}
            >
              <MenuItem value="">
                <Typography variant="body2" color="text.secondary">None</Typography>
              </MenuItem>
              {STORY_POINT_VALUES.map((points) => (
                <MenuItem key={points} value={String(points)}>{points}</MenuItem>
              ))}
            </Select>
          </Field>
          <Field label="Due date">
            <TextField
              type="date"
              size="small"
              fullWidth
              key={task.due_date ?? 'none'}
              defaultValue={task.due_date ?? ''}
              onBlur={(event) => {
                const next = event.target.value || null
                if (next !== (task.due_date ?? null)) onSave({ due_date: next })
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') (event.target as HTMLInputElement).blur()
              }}
              slotProps={{ htmlInput: { 'aria-label': 'Due date' } }}
              sx={{ '& .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' } }}
            />
          </Field>
          <Field label="Repeats">
            <Select
              value={task.recurrence ?? ''}
              displayEmpty
              size="small"
              inputProps={{ 'aria-label': 'Repeats' }}
              onChange={(event) => onSave({ recurrence: (event.target.value || null) as TaskRecurrence | null })}
              renderValue={(value) => (
                <Typography variant="body2" color={value ? 'text.primary' : 'text.secondary'}>
                  {value ? TASK_RECURRENCE_LABELS[value as TaskRecurrence] : 'Never'}
                </Typography>
              )}
              sx={quietSelectSx}
            >
              <MenuItem value="">Never</MenuItem>
              {TASK_RECURRENCES.map((recurrence) => (
                <MenuItem key={recurrence} value={recurrence}>{TASK_RECURRENCE_LABELS[recurrence]}</MenuItem>
              ))}
            </Select>
          </Field>
          <Field label="Labels">
            <TaskLabels workspaceUuid={task.workspace_uuid} value={task.labels ?? []} onChange={onLabels} />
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
