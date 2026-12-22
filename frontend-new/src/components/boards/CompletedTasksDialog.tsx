import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListSubheader,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { CloseRounded, SearchRounded } from '@mui/icons-material'
import { UserAvatar } from '@/components/UserAvatar'
import { TaskPriorityBadge } from '@/components/tasks/TaskPriorityBadge'
import { TaskPriorityFilter } from '@/components/tasks/TaskPriorityFilter'
import { fetchCompletedTasks } from '@/services/boardService'
import type { BoardList, BoardTask } from '@/types/board'
import type { TaskPriority } from '@/types/task'

type Loaded = { key: string; tasks: BoardTask[]; page: number; lastPage: number; total: number }

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

function finishedAt(task: BoardTask) {
  return new Date(task.list_entered_at ?? task.updated_at)
}

function groupByMonth(tasks: BoardTask[]) {
  const groups: { label: string; tasks: BoardTask[] }[] = []
  for (const task of tasks) {
    const label = monthFormat.format(finishedAt(task))
    const last = groups[groups.length - 1]
    if (last?.label === label) last.tasks.push(task)
    else groups.push({ label, tasks: [task] })
  }
  return groups
}

function CompletedTaskRow({ task, onOpen }: { task: BoardTask; onOpen: () => void }) {
  return (
    <ListItemButton onClick={onOpen} sx={{ borderRadius: '8px', gap: 1.5, py: 1 }}>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
          {task.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.02em' }}>
          {task.reference}
        </Typography>
      </Box>
      <TaskPriorityBadge priority={task.priority} />
      {task.points ? (
        <Typography
          variant="caption"
          sx={{ fontWeight: 700, minWidth: 20, px: 0.75, textAlign: 'center', borderRadius: '10px', bgcolor: 'action.selected', color: 'text.secondary' }}
        >
          {task.points}
        </Typography>
      ) : null}
      <Typography variant="caption" color="text.secondary" sx={{ width: 52, textAlign: 'right', flexShrink: 0 }}>
        {dayFormat.format(finishedAt(task))}
      </Typography>
      <UserAvatar user={task.assigned_to} size={24} />
    </ListItemButton>
  )
}

/**
 * Browse every task in a done column, including the older ones the board hides, newest first
 * and grouped by the month they were finished.
 */
export function CompletedTasksDialog({
  list,
  workspaceUuid,
  boardUuid,
  refreshKey,
  priorityFilter,
  onPriorityFilterChange,
  onClose,
  onOpenTask,
}: {
  list: BoardList | null
  workspaceUuid: string
  boardUuid: string
  /** Changes when the board reloads, so edits made from the task dialog show here too. */
  refreshKey: number
  priorityFilter: TaskPriority | ''
  onPriorityFilterChange: (priority: TaskPriority | '') => void
  onClose: () => void
  onOpenTask: (reference: string) => void
}) {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const listUuid = list?.uuid ?? null
  const requestKey = `${listUuid}|${debouncedSearch}|${priorityFilter}|${refreshKey}`

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!listUuid) return
    let cancelled = false
    fetchCompletedTasks(workspaceUuid, boardUuid, listUuid, { search: debouncedSearch, page: 1, priority: priorityFilter })
      .then((result) => {
        if (cancelled) return
        setFailed(null)
        setLoaded({ key: requestKey, tasks: result.data, page: result.meta.current_page, lastPage: result.meta.last_page, total: result.meta.total })
      })
      .catch(() => {
        if (!cancelled) setFailed(requestKey)
      })
    return () => {
      cancelled = true
    }
  }, [boardUuid, debouncedSearch, listUuid, priorityFilter, requestKey, workspaceUuid])

  const current = loaded?.key === requestKey ? loaded : null
  const loading = !current && failed !== requestKey
  const groups = useMemo(() => groupByMonth(current?.tasks ?? []), [current])

  const loadMore = async () => {
    if (!current || !listUuid) return
    setLoadingMore(true)
    try {
      const result = await fetchCompletedTasks(workspaceUuid, boardUuid, listUuid, { search: debouncedSearch, page: current.page + 1, priority: priorityFilter })
      setLoaded((previous) => previous?.key === current.key
        ? { ...previous, tasks: [...previous.tasks, ...result.data], page: result.meta.current_page, lastPage: result.meta.last_page }
        : previous)
    } catch {
      // The API client shows the error.
    } finally {
      setLoadingMore(false)
    }
  }

  const close = () => {
    onClose()
    setSearch('')
    setDebouncedSearch('')
  }

  return (
    <Dialog open={Boolean(list)} onClose={close} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { height: { sm: '80vh' } } } }}>
      <DialogTitle sx={{ pr: 6 }}>
        {list?.name ?? 'Completed'}
        <Typography variant="body2" color="text.secondary">
          {current ? `${current.total} task${current.total === 1 ? '' : 's'}, most recently finished first` : 'Everything finished in this column'}
        </Typography>
        <IconButton aria-label="Close" onClick={close} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseRounded />
        </IconButton>
      </DialogTitle>
      <Stack spacing={1} direction={{ xs: 'column', sm: 'row' }} sx={{ px: 3, pb: 1.5 }}>
        <TextField
          autoFocus
          fullWidth
          size="small"
          placeholder="Search by name or reference"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <TaskPriorityFilter value={priorityFilter} onChange={onPriorityFilterChange} />
      </Stack>
      <DialogContent dividers sx={{ px: 1.5, pt: 0 }}>
        {loading ? (
          <Stack sx={{ alignItems: 'center', py: 6 }}>
            <CircularProgress size={28} />
          </Stack>
        ) : failed === requestKey ? (
          <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
            Could not load the tasks.
          </Typography>
        ) : groups.length === 0 ? (
          <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
            {debouncedSearch || priorityFilter ? 'No tasks match your filters.' : 'No tasks in this column yet.'}
          </Typography>
        ) : (
          <>
            {groups.map((group) => (
              <List
                key={group.label}
                dense
                subheader={
                  <ListSubheader disableSticky={false} sx={{ bgcolor: 'background.paper', fontWeight: 700, lineHeight: '36px', px: 1.5 }}>
                    {group.label}
                  </ListSubheader>
                }
              >
                {group.tasks.map((task) => (
                  <CompletedTaskRow key={task.uuid} task={task} onOpen={() => onOpenTask(task.reference)} />
                ))}
              </List>
            ))}
            {current && current.page < current.lastPage ? (
              <Stack sx={{ alignItems: 'center', py: 1.5 }}>
                <Button onClick={() => void loadMore()} disabled={loadingMore}>
                  {loadingMore ? 'Loading…' : 'Load more'}
                </Button>
              </Stack>
            ) : null}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
