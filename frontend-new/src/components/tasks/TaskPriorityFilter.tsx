import { MenuItem, Select } from '@mui/material'
import { TaskPriorityBadge } from '@/components/tasks/TaskPriorityBadge'
import { TASK_PRIORITIES, type TaskPriority } from '@/types/task'

export function TaskPriorityFilter({ value, onChange }: { value: TaskPriority | ''; onChange: (priority: TaskPriority | '') => void }) {
  return (
    <Select
      size="small"
      displayEmpty
      value={value}
      onChange={(event) => onChange(event.target.value as TaskPriority | '')}
      inputProps={{ 'aria-label': 'Filter by priority' }}
      sx={{ minWidth: 144 }}
    >
      <MenuItem value="">All priorities</MenuItem>
      {TASK_PRIORITIES.map((priority) => (
        <MenuItem key={priority} value={priority}><TaskPriorityBadge priority={priority} /></MenuItem>
      ))}
    </Select>
  )
}
