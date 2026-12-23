import { Box, Paper, Stack, Tooltip, Typography } from '@mui/material'
import { AttachFileRounded, ChatBubbleOutlineRounded, NotesRounded } from '@mui/icons-material'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { UserAvatar } from '@/components/UserAvatar'
import { LabelChips, TaskBadges } from '@/components/tasks/TaskBadges'
import { TaskPriorityBadge } from '@/components/tasks/TaskPriorityBadge'
import type { BoardTask } from '@/types/board'

function MetaIcon({ icon, label, count }: { icon: ReactNode; label: string; count?: number }) {
  return (
    <Tooltip title={label} arrow>
      <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: 'text.secondary' }}>
        {icon}
        {count ? <Typography variant="caption" sx={{ fontWeight: 600 }}>{count}</Typography> : null}
      </Stack>
    </Tooltip>
  )
}

/**
 * Card content shared by the sortable card and the drag overlay.
 */
export function BoardTaskCardBody({ task, isOverlay = false, done = false }: { task: BoardTask; isOverlay?: boolean; done?: boolean }) {
  const compact = useAuth().user?.preferences?.density === 'compact'

  return (
    <Paper
      elevation={0}
      sx={{
        p: compact ? 1 : 1.5,
        borderRadius: '8px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        cursor: isOverlay ? 'grabbing' : 'pointer',
        boxShadow: isOverlay ? '0 12px 28px rgba(9, 30, 66, 0.25)' : '0 1px 1px rgba(9, 30, 66, 0.12)',
        transform: isOverlay ? 'rotate(2deg)' : undefined,
        transition: 'background-color 120ms ease, box-shadow 120ms ease',
        '&:hover': isOverlay ? undefined : { bgcolor: 'action.hover' },
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: compact ? 0.5 : 1.25 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 500,
            lineHeight: compact ? 1.35 : 1.45,
            fontSize: compact ? 13 : undefined,
            flex: 1,
            minWidth: 0,
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitLineClamp: compact ? 2 : 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {task.name}
        </Typography>
        <TaskPriorityBadge priority={task.priority} />
      </Stack>
      {task.labels?.length ? <Box sx={{ mb: 0.75 }}><LabelChips labels={task.labels} /></Box> : null}
      {task.due_date || task.checklist_count || task.open_blockers_count || task.recurrence ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.75 }}>
          <TaskBadges task={task} done={done} />
        </Stack>
      ) : null}
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
          {task.reference}
        </Typography>
        {task.description?.trim() ? <MetaIcon icon={<NotesRounded sx={{ fontSize: 16 }} />} label="Has description" /> : null}
        {task.comments_count ? (
          <MetaIcon icon={<ChatBubbleOutlineRounded sx={{ fontSize: 14 }} />} label={`${task.comments_count} comments`} count={task.comments_count} />
        ) : null}
        {task.attachments_count ? (
          <MetaIcon icon={<AttachFileRounded sx={{ fontSize: 15 }} />} label={`${task.attachments_count} attachments`} count={task.attachments_count} />
        ) : null}
        <Box sx={{ flex: 1 }} />
        {task.points ? (
          <Tooltip title={`${task.points} story ${task.points === 1 ? 'point' : 'points'}`} arrow>
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, minWidth: 20, px: 0.75, textAlign: 'center', borderRadius: '10px', bgcolor: 'action.selected', color: 'text.secondary' }}
            >
              {task.points}
            </Typography>
          </Tooltip>
        ) : null}
        <UserAvatar user={task.assigned_to} size={compact ? 20 : 24} />
      </Stack>
    </Paper>
  )
}

export function BoardTaskCard({ task, onOpen, done }: { task: BoardTask; onOpen: () => void; done?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.uuid })

  return (
    <Box
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      sx={{
        opacity: isDragging ? 0.35 : 1,
        outline: 'none',
        borderRadius: '8px',
        '&:focus-visible': { boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}` },
      }}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          onOpen()
        }
      }}
      aria-label={`${task.reference} ${task.name}`}
      {...attributes}
      {...listeners}
    >
      <BoardTaskCardBody task={task} done={done} />
    </Box>
  )
}
