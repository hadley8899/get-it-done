import { Button, Dialog, DialogContent, DialogTitle, Link, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { bulkArchiveTasks, fetchArchivedTasks } from '@/services/taskService'
import type { MyWorkTask } from '@/types/task'

function ArchivedTasks({
  workspaceUuid,
  boardUuid,
  onOpenTask,
  onRestored,
}: {
  workspaceUuid: string
  boardUuid: string
  onOpenTask: (reference: string) => void
  onRestored: () => void
}) {
  const [tasks, setTasks] = useState<MyWorkTask[] | null>(null)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)

  const load = useCallback(
    () =>
      fetchArchivedTasks(workspaceUuid, boardUuid, page)
        .then((result) => {
          setTasks(result.data)
          setLastPage(result.meta.last_page)
        })
        .catch(() => setTasks([])),
    [boardUuid, page, workspaceUuid],
  )

  useEffect(() => {
    void load()
  }, [load])

  if (tasks === null) return <Typography color="text.secondary">Loading…</Typography>
  if (tasks.length === 0) return <Typography color="text.secondary">Nothing is archived on this board.</Typography>

  return (
    <Stack spacing={1}>
      {tasks.map((task) => (
        <Stack key={task.uuid} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Link component="button" underline="hover" variant="body2" onClick={() => onOpenTask(task.reference)} sx={{ flex: 1, textAlign: 'left' }}>
            {task.reference} {task.name}
          </Link>
          <Typography variant="caption" color="text.secondary">{task.list_name}</Typography>
          <Button
            size="small"
            onClick={() =>
              void bulkArchiveTasks([task.uuid], false)
                .then(() => {
                  onRestored()
                  return load()
                })
                .catch(() => undefined)
            }
          >
            Restore
          </Button>
        </Stack>
      ))}
      {lastPage > 1 ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
          <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Typography variant="caption">Page {page} of {lastPage}</Typography>
          <Button size="small" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</Button>
        </Stack>
      ) : null}
    </Stack>
  )
}

export function ArchivedTasksDialog({ open, onClose, ...props }: Parameters<typeof ArchivedTasks>[0] & { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Archived tasks</DialogTitle>
      <DialogContent>{open ? <ArchivedTasks {...props} /> : null}</DialogContent>
    </Dialog>
  )
}
