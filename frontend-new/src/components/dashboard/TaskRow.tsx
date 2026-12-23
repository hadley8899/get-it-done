import { Box, Chip, Stack, Typography } from '@mui/material'
import { ChatBubbleOutlineRounded } from '@mui/icons-material'
import { Link as RouterLink } from 'react-router-dom'
import { UserAvatar } from '@/components/UserAvatar'
import { LabelChips, TaskBadges } from '@/components/tasks/TaskBadges'
import { TaskPriorityBadge } from '@/components/tasks/TaskPriorityBadge'
import { formatRelative } from '@/components/tasks/formatRelative'
import type { MyWorkTask } from '@/types/task'

/**
 * One task in a dashboard list; opens the full task page.
 */
export function TaskRow({
  task,
  showStatus = false,
  showAssignee = false,
  showUpdated = false,
  done = false,
}: {
  done?: boolean
  task: MyWorkTask
  showStatus?: boolean
  showAssignee?: boolean
  showUpdated?: boolean
}) {
  return (
    <Box
      component={RouterLink}
      to={`/tasks/${task.reference}`}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1.5,
        py: 1,
        borderRadius: '8px',
        color: 'inherit',
        textDecoration: 'none',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Stack sx={{ flex: 1, minWidth: 0 }} spacing={0.25}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{task.name}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap>
          <Box component="span" sx={{ fontWeight: 700 }}>{task.reference}</Box>
          {' · '}{task.board.name}
          {showUpdated ? ` · ${formatRelative(task.updated_at)}` : ''}
        </Typography>
      </Stack>
      <Box sx={{ display: { xs: 'none', md: 'block' } }}><LabelChips labels={task.labels} /></Box>
      <TaskBadges task={task} done={done || task.is_done} />
      <TaskPriorityBadge priority={task.priority} />
      {task.comments_count ? (
        <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: 'text.secondary', display: { xs: 'none', sm: 'flex' } }}>
          <ChatBubbleOutlineRounded sx={{ fontSize: 14 }} />
          <Typography variant="caption">{task.comments_count}</Typography>
        </Stack>
      ) : null}
      {showStatus ? <Chip label={task.list_name} size="small" sx={{ borderRadius: '6px', fontWeight: 600, maxWidth: 140 }} /> : null}
      {showAssignee ? <UserAvatar user={task.assigned_to} size={24} /> : null}
    </Box>
  )
}
