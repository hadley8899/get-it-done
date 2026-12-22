import { Chip } from '@mui/material'
import { DEFAULT_TASK_PRIORITY, TASK_PRIORITY_LABELS, type TaskPriority } from '@/types/task'

const colors = {
  low: 'info',
  normal: 'default',
  high: 'warning',
  urgent: 'error',
} as const

export function TaskPriorityBadge({ priority = DEFAULT_TASK_PRIORITY }: { priority?: TaskPriority }) {
  return (
    <Chip
      label={TASK_PRIORITY_LABELS[priority]}
      title={`${TASK_PRIORITY_LABELS[priority]} priority`}
      color={colors[priority]}
      variant={priority === 'urgent' ? 'filled' : 'outlined'}
      size="small"
      sx={{ height: 21, borderRadius: '5px', fontWeight: 600, fontSize: 11, flexShrink: 0, '& .MuiChip-label': { px: 0.75 } }}
    />
  )
}
