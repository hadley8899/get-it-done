import { Box, Stack, Tooltip, Typography } from '@mui/material'
import { AutorenewRounded, BlockRounded, ChecklistRounded, EventRounded } from '@mui/icons-material'
import { formatDueDate, isOverdue } from '@/components/tasks/dueDate'
import type { Label, TaskExtras } from '@/types/task'

export function LabelChips({ labels }: { labels?: Label[] }) {
  if (!labels?.length) return null

  return (
    <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 0.5 }}>
      {labels.map((label) => (
        <Box
          key={label.uuid}
          component="span"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 0.75, borderRadius: '6px', border: '1px solid', borderColor: 'divider', fontSize: 11, fontWeight: 600, lineHeight: '18px' }}
        >
          <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: label.color }} />
          {label.name}
        </Box>
      ))}
    </Stack>
  )
}

/** Due date, checklist progress, blocked and repeat markers. `done` stops a date showing as overdue. */
export function TaskBadges({ task, done = false }: { task: TaskExtras; done?: boolean }) {
  const overdue = !done && isOverdue(task.due_date)

  return (
    <>
      {task.due_date ? (
        <Tooltip title={overdue ? `Overdue: ${task.due_date}` : `Due ${task.due_date}`} arrow>
          <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: overdue ? 'error.main' : 'text.secondary', whiteSpace: 'nowrap' }}>
            <EventRounded sx={{ fontSize: 14 }} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>{formatDueDate(task.due_date)}</Typography>
          </Stack>
        </Tooltip>
      ) : null}
      {task.checklist_count ? (
        <Tooltip title="Checklist" arrow>
          <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: 'text.secondary' }}>
            <ChecklistRounded sx={{ fontSize: 15 }} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>{task.checklist_done_count ?? 0}/{task.checklist_count}</Typography>
          </Stack>
        </Tooltip>
      ) : null}
      {task.open_blockers_count ? (
        <Tooltip title={`Blocked by ${task.open_blockers_count} unfinished task${task.open_blockers_count === 1 ? '' : 's'}`} arrow>
          <BlockRounded color="error" sx={{ fontSize: 15 }} />
        </Tooltip>
      ) : null}
      {task.recurrence ? (
        <Tooltip title={`Repeats ${task.recurrence}`} arrow>
          <AutorenewRounded sx={{ fontSize: 15, color: 'text.secondary' }} />
        </Tooltip>
      ) : null}
    </>
  )
}
