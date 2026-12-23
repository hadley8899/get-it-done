import { Button, Divider, Paper, Stack, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { TaskRow } from '@/components/dashboard/TaskRow'
import { isOverdue } from '@/components/tasks/dueDate'
import type { MyWorkTask } from '@/types/task'

const COLLAPSED_GROUP_SIZE = 5

/** Work in flight first, then blocked, then queued work, then backlog. */
function statusRank(name: string) {
  if (/backlog|icebox|someday|ideas?/i.test(name)) return 3
  if (/progress|doing|review|testing|qa|active/i.test(name)) return 0
  if (/block/i.test(name)) return 1
  return 2
}

function TaskGroup({
  title,
  tasks,
  expanded,
  onToggle,
  note,
}: {
  title: string
  tasks: MyWorkTask[]
  expanded: boolean
  onToggle: () => void
  note?: string
}) {
  return (
    <Stack spacing={0.25}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ px: 1.5, pt: 0.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}
      >
        {title} · {tasks.length}
      </Typography>
      {(expanded ? tasks : tasks.slice(0, COLLAPSED_GROUP_SIZE)).map((task) => (
        <TaskRow key={task.uuid} task={task} showStatus={title === 'Recently done'} done={title === 'Recently done'} />
      ))}
      {tasks.length > COLLAPSED_GROUP_SIZE ? (
        <Button size="small" onClick={onToggle} sx={{ alignSelf: 'flex-start', minHeight: 28, ml: 0.5 }}>
          {expanded ? 'Show fewer' : `Show all ${tasks.length}`}
        </Button>
      ) : null}
      {note ? <Typography variant="caption" color="text.secondary" sx={{ px: 1.5 }}>{note}</Typography> : null}
    </Stack>
  )
}

/**
 * Open tasks assigned to the user, grouped by status. The server decides what counts as done,
 * so finished work never crowds open work out; recently finished tasks sit behind a toggle.
 */
export function AssignedTasks({ tasks, done, doneCount }: { tasks: MyWorkTask[]; done: MyWorkTask[]; doneCount: number }) {
  const [showDone, setShowDone] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])

  const groups = useMemo(() => {
    const byStatus = new Map<string, MyWorkTask[]>()
    for (const task of tasks) {
      byStatus.set(task.list_name, [...(byStatus.get(task.list_name) ?? []), task])
    }
    // Soonest due first; undated tasks keep their most-recently-updated order.
    byStatus.forEach((entries) => entries.sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')))
    return [...byStatus.entries()].sort(([a], [b]) => statusRank(a) - statusRank(b) || a.localeCompare(b))
  }, [tasks])

  const toggle = (key: string) =>
    setExpanded((current) => (current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key]))

  const overdue = tasks.filter((task) => isOverdue(task.due_date)).length

  return (
    <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none' }}>
      <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>
          Assigned to me{' '}
          <Typography component="span" color="text.secondary">{tasks.length}</Typography>
          {overdue ? <Typography component="span" variant="body2" color="error" sx={{ ml: 1, fontWeight: 700 }}>{overdue} overdue</Typography> : null}
        </Typography>
        {doneCount > 0 ? (
          <Button size="small" onClick={() => setShowDone((current) => !current)} sx={{ minHeight: 30 }}>
            {showDone ? 'Hide done' : `Show done (${doneCount})`}
          </Button>
        ) : null}
      </Stack>
      <Divider />
      {groups.length === 0 && !showDone ? (
        <Typography color="text.secondary" sx={{ px: 2, py: 3 }}>
          Nothing assigned to you right now.
        </Typography>
      ) : (
        <Stack sx={{ p: 1 }} spacing={1.5}>
          {groups.map(([status, statusTasks]) => (
            <TaskGroup
              key={status}
              title={status}
              tasks={statusTasks}
              expanded={expanded.includes(status)}
              onToggle={() => toggle(status)}
            />
          ))}
          {showDone && done.length > 0 ? (
            <TaskGroup
              title="Recently done"
              tasks={done}
              expanded={expanded.includes('__done')}
              onToggle={() => toggle('__done')}
              note={doneCount > done.length ? `Showing your ${done.length} most recently finished of ${doneCount}.` : undefined}
            />
          ) : null}
        </Stack>
      )}
    </Paper>
  )
}
