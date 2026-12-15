import { Button, Divider, Paper, Stack, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { TaskRow } from '@/components/dashboard/TaskRow'
import type { MyWorkTask } from '@/types/task'

const DONE_PATTERN = /\b(done|complete|completed|closed|shipped|released|archived?)\b/i

const COLLAPSED_GROUP_SIZE = 5

function isDoneList(name: string) {
  return DONE_PATTERN.test(name)
}

/** Work in flight first, then queued work, then backlog, then finished. */
function statusRank(name: string) {
  if (isDoneList(name)) return 4
  if (/backlog|icebox|someday|ideas?/i.test(name)) return 3
  if (/progress|doing|review|testing|qa|active/i.test(name)) return 0
  if (/block/i.test(name)) return 1
  return 2
}

/**
 * Tasks assigned to the user, grouped by status; finished work is hidden behind a toggle.
 */
export function AssignedTasks({ tasks }: { tasks: MyWorkTask[] }) {
  const [showDone, setShowDone] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])
  const doneCount = tasks.filter((task) => isDoneList(task.list_name)).length

  const groups = useMemo(() => {
    const visible = showDone ? tasks : tasks.filter((task) => !isDoneList(task.list_name))
    const byStatus = new Map<string, MyWorkTask[]>()
    for (const task of visible) {
      byStatus.set(task.list_name, [...(byStatus.get(task.list_name) ?? []), task])
    }
    return [...byStatus.entries()].sort(([a], [b]) => statusRank(a) - statusRank(b) || a.localeCompare(b))
  }, [showDone, tasks])

  return (
    <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none' }}>
      <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>
          Assigned to me{' '}
          <Typography component="span" color="text.secondary">{tasks.length - doneCount}</Typography>
        </Typography>
        {doneCount > 0 ? (
          <Button size="small" onClick={() => setShowDone((current) => !current)} sx={{ minHeight: 30 }}>
            {showDone ? 'Hide done' : `Show done (${doneCount})`}
          </Button>
        ) : null}
      </Stack>
      <Divider />
      {groups.length === 0 ? (
        <Typography color="text.secondary" sx={{ px: 2, py: 3 }}>
          Nothing assigned to you right now.
        </Typography>
      ) : (
        <Stack sx={{ p: 1 }} spacing={1.5}>
          {groups.map(([status, statusTasks]) => (
            <Stack key={status} spacing={0.25}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ px: 1.5, pt: 0.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}
              >
                {status} · {statusTasks.length}
              </Typography>
              {(expanded.includes(status) ? statusTasks : statusTasks.slice(0, COLLAPSED_GROUP_SIZE)).map((task) => (
                <TaskRow key={task.uuid} task={task} />
              ))}
              {statusTasks.length > COLLAPSED_GROUP_SIZE ? (
                <Button
                  size="small"
                  onClick={() => setExpanded((current) => (current.includes(status) ? current.filter((entry) => entry !== status) : [...current, status]))}
                  sx={{ alignSelf: 'flex-start', minHeight: 28, ml: 0.5 }}
                >
                  {expanded.includes(status) ? 'Show fewer' : `Show all ${statusTasks.length}`}
                </Button>
              ) : null}
            </Stack>
          ))}
        </Stack>
      )}
    </Paper>
  )
}
