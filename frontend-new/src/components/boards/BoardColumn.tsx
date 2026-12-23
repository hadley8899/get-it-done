import { Box, Button, MenuItem, Stack, TextField } from '@mui/material'
import { AddRounded, HistoryRounded } from '@mui/icons-material'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { BoardColumnHeader } from '@/components/boards/BoardColumnHeader'
import { BoardTaskCard } from '@/components/boards/BoardTaskCard'
import { TaskPriorityBadge } from '@/components/tasks/TaskPriorityBadge'
import type { BoardList, BoardTask } from '@/types/board'
import { DEFAULT_TASK_PRIORITY, TASK_PRIORITIES, type TaskPriority } from '@/types/task'

function QuickAddTask({ onCreate }: { onCreate: (name: string, priority: TaskPriority) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const { register, control, handleSubmit, reset, formState: { isSubmitting } } = useForm<{ name: string; priority: TaskPriority }>({
    defaultValues: { name: '', priority: DEFAULT_TASK_PRIORITY },
  })
  const name = useWatch({ control, name: 'name' })

  const submit = handleSubmit(async (values) => {
    const trimmed = values.name.trim()
    if (!trimmed) {
      return
    }
    try {
      await onCreate(trimmed, values.priority)
      reset()
    } catch {
      // The board already showed an error toast; keep the text so it can be retried.
    }
  })

  const close = () => {
    setOpen(false)
    reset()
  }

  if (!open) {
    return (
      <Button
        fullWidth
        startIcon={<AddRounded />}
        onClick={() => setOpen(true)}
        sx={{ justifyContent: 'flex-start', color: 'text.secondary', borderRadius: '8px', minHeight: 36, px: 1 }}
      >
        Create
      </Button>
    )
  }

  return (
    <Stack component="form" spacing={1} onSubmit={submit}>
      <TextField
        autoFocus
        multiline
        size="small"
        placeholder="What needs to be done?"
        disabled={isSubmitting}
        {...register('name', { required: true })}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            void submit()
          }
          if (event.key === 'Escape') {
            close()
          }
        }}
        slotProps={{ input: { sx: { bgcolor: 'background.paper', borderRadius: '8px' } } }}
      />
      <Controller
        name="priority"
        control={control}
        render={({ field }) => (
          <TextField {...field} select label="Priority" size="small" disabled={isSubmitting} sx={{ bgcolor: 'background.paper', borderRadius: '8px' }}>
            {TASK_PRIORITIES.map((priority) => (
              <MenuItem key={priority} value={priority}><TaskPriorityBadge priority={priority} /></MenuItem>
            ))}
          </TextField>
        )}
      />
      <Stack direction="row" spacing={1}>
        <Button type="submit" size="small" variant="contained" disabled={!name.trim() || isSubmitting} sx={{ minHeight: 32 }}>
          {isSubmitting ? 'Creating…' : 'Create'}
        </Button>
        <Button size="small" onClick={close} disabled={isSubmitting} sx={{ minHeight: 32 }}>
          Cancel
        </Button>
      </Stack>
    </Stack>
  )
}

export function BoardColumn({
  list,
  visibleTasks,
  translucent,
  canMoveLeft,
  canMoveRight,
  onOpenTask,
  onCreateTask,
  onRenameList,
  onMoveList,
  onDeleteList,
  onViewCompleted,
  onArchiveTasks,
}: {
  onArchiveTasks: (list: BoardList) => void
  list: BoardList
  visibleTasks: BoardTask[]
  translucent: boolean
  onOpenTask: (task: BoardTask) => void
  canMoveLeft: boolean
  canMoveRight: boolean
  onCreateTask: (listUuid: string, name: string, priority: TaskPriority) => Promise<void>
  onRenameList: (listUuid: string, name: string) => void
  onMoveList: (listUuid: string, direction: -1 | 1) => void
  onDeleteList: (list: BoardList) => void
  onViewCompleted: (list: BoardList) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: list.uuid })
  const hiddenCount = list.tasks.length - visibleTasks.length

  return (
    <Box
      sx={{
        width: 288,
        flexShrink: 0,
        maxHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '12px',
        bgcolor: (theme) => translucent
          ? (theme.palette.mode === 'dark' ? 'rgba(16, 22, 31, 0.82)' : 'rgba(241, 242, 244, 0.9)')
          : (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#f1f2f4'),
        backdropFilter: translucent ? 'blur(8px)' : undefined,
        outline: isOver ? '2px solid' : 'none',
        outlineColor: 'primary.light',
        transition: 'outline-color 120ms ease',
      }}
    >
      <BoardColumnHeader
        name={list.name}
        count={hiddenCount > 0 ? `${visibleTasks.length} of ${list.tasks.length}` : String(list.tasks.length)}
        canMoveLeft={canMoveLeft}
        canMoveRight={canMoveRight}
        onRename={(name) => onRenameList(list.uuid, name)}
        onMove={(direction) => onMoveList(list.uuid, direction)}
        onDelete={() => onDeleteList(list)}
        onArchiveTasks={() => onArchiveTasks(list)}
      />

      <SortableContext id={list.uuid} items={visibleTasks.map((task) => task.uuid)} strategy={verticalListSortingStrategy}>
        <Stack
          ref={setNodeRef}
          spacing={1}
          sx={{ px: 1, pb: 1, minHeight: 48, overflowY: 'auto', flex: '1 1 auto' }}
        >
          {visibleTasks.map((task) => (
            <BoardTaskCard key={task.uuid} task={task} done={list.is_done} onOpen={() => onOpenTask(task)} />
          ))}
        </Stack>
      </SortableContext>

      <Box sx={{ px: 1, pb: 1 }}>
        {list.hidden_tasks_count ? (
          <Button
            fullWidth
            size="small"
            startIcon={<HistoryRounded />}
            onClick={() => onViewCompleted(list)}
            sx={{ justifyContent: 'flex-start', color: 'text.secondary', borderRadius: '8px', minHeight: 32, px: 1, mb: 0.5, fontWeight: 500 }}
          >
            {list.hidden_tasks_count} older task{list.hidden_tasks_count === 1 ? '' : 's'} ·&nbsp;<Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>View all</Box>
          </Button>
        ) : null}
        <QuickAddTask onCreate={(name, priority) => onCreateTask(list.uuid, name, priority)} />
      </Box>
    </Box>
  )
}
