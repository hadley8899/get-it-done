import { Box, Button, Stack, TextField, Typography } from '@mui/material'
import { AddRounded } from '@mui/icons-material'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useState } from 'react'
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
  onOpenTask,
  onCreateTask,
}: {
  list: BoardList
  visibleTasks: BoardTask[]
  translucent: boolean
  onOpenTask: (task: BoardTask) => void
  onCreateTask: (listUuid: string, name: string) => Promise<void>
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
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 1.5, pt: 1.5, pb: 1 }}>
        <Typography
          variant="caption"
          sx={{ fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}
          noWrap
        >
          {list.name}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
          {hiddenCount > 0 ? `${visibleTasks.length} of ${list.tasks.length}` : list.tasks.length}
        </Typography>
      </Stack>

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
        <QuickAddTask onCreate={(name) => onCreateTask(list.uuid, name)} />
      </Box>
    </Box>
  )
}
