import { Box, Button, Stack, TextField } from '@mui/material'
import { AddRounded, HistoryRounded } from '@mui/icons-material'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useState } from 'react'
import { BoardColumnHeader } from '@/components/boards/BoardColumnHeader'
import { BoardTaskCard } from '@/components/boards/BoardTaskCard'
import type { BoardList, BoardTask } from '@/types/board'

function QuickAddTask({ onCreate }: { onCreate: (name: string) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed || saving) {
      return
    }
    setSaving(true)
    try {
      await onCreate(trimmed)
      setName('')
    } catch {
      // The board already showed an error toast; keep the text so it can be retried.
    } finally {
      setSaving(false)
    }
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
    <Stack spacing={1}>
      <TextField
        autoFocus
        multiline
        size="small"
        placeholder="What needs to be done?"
        value={name}
        disabled={saving}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            void submit()
          }
          if (event.key === 'Escape') {
            setOpen(false)
            setName('')
          }
        }}
        onBlur={() => {
          if (!name.trim()) {
            setOpen(false)
          }
        }}
        slotProps={{ input: { sx: { bgcolor: 'background.paper', borderRadius: '8px' } } }}
      />
      <Stack direction="row" spacing={1}>
        <Button size="small" variant="contained" disabled={!name.trim() || saving} onClick={() => void submit()} sx={{ minHeight: 32 }}>
          {saving ? 'Creating…' : 'Create'}
        </Button>
        <Button size="small" onClick={() => { setOpen(false); setName('') }} sx={{ minHeight: 32 }}>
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
}: {
  list: BoardList
  visibleTasks: BoardTask[]
  translucent: boolean
  onOpenTask: (task: BoardTask) => void
  canMoveLeft: boolean
  canMoveRight: boolean
  onCreateTask: (listUuid: string, name: string) => Promise<void>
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
      />

      <SortableContext id={list.uuid} items={visibleTasks.map((task) => task.uuid)} strategy={verticalListSortingStrategy}>
        <Stack
          ref={setNodeRef}
          spacing={1}
          sx={{ px: 1, pb: 1, minHeight: 48, overflowY: 'auto', flex: '1 1 auto' }}
        >
          {visibleTasks.map((task) => (
            <BoardTaskCard key={task.uuid} task={task} onOpen={() => onOpenTask(task)} />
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
        <QuickAddTask onCreate={(name) => onCreateTask(list.uuid, name)} />
      </Box>
    </Box>
  )
}
