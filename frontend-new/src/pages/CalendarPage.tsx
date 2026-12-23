import { Box, Button, FormControlLabel, IconButton, Paper, Stack, Switch, Typography } from '@mui/material'
import { ChevronLeftRounded, ChevronRightRounded } from '@mui/icons-material'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { toDateKey } from '@/components/tasks/dueDate'
import { fetchCalendarTasks } from '@/services/taskService'
import type { MyWorkTask } from '@/types/task'

/** Six weeks starting on the Monday on or before the first of the month. */
function monthGrid(month: Date) {
  const start = new Date(month.getFullYear(), month.getMonth(), 1)
  start.setDate(1 - ((start.getDay() + 6) % 7))
  return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
}

export function CalendarPage() {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [mine, setMine] = useState(true)
  const [tasks, setTasks] = useState<MyWorkTask[]>([])
  const days = useMemo(() => monthGrid(month), [month])
  const todayKey = toDateKey(new Date())

  const load = useCallback(
    (isCurrent: () => boolean = () => true) =>
      fetchCalendarTasks(toDateKey(days[0]), toDateKey(days[41]), mine)
        .then((data) => isCurrent() && setTasks(data))
        .catch(() => undefined),
    [days, mine],
  )

  useEffect(() => {
    let current = true
    void load(() => current)
    const captured = () => void load(() => current)
    window.addEventListener('task:captured', captured)
    return () => {
      current = false
      window.removeEventListener('task:captured', captured)
    }
  }, [load])

  const byDay = useMemo(() => {
    const result = new Map<string, MyWorkTask[]>()
    for (const task of tasks) {
      result.set(task.due_date!, [...(result.get(task.due_date!) ?? []), task])
    }
    return result
  }, [tasks])

  const step = (amount: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1))
  const inMonth = (day: Date) => day.getMonth() === month.getMonth()

  return (
    <Stack spacing={2}>
      <PageHeader compact title="Calendar" description="Tasks by due date." />
      <Stack direction="row" useFlexGap sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <IconButton aria-label="Previous month" onClick={() => step(-1)}><ChevronLeftRounded /></IconButton>
        <Typography variant="h6" sx={{ minWidth: 180, textAlign: 'center' }}>
          {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </Typography>
        <IconButton aria-label="Next month" onClick={() => step(1)}><ChevronRightRounded /></IconButton>
        <Button size="small" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</Button>
        <Box sx={{ flex: 1 }} />
        <FormControlLabel control={<Switch checked={mine} onChange={(event) => setMine(event.target.checked)} />} label="Only mine" />
      </Stack>
      <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ display: { xs: 'none', md: 'grid' }, gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
          {days.slice(0, 7).map((day) => (
            <Typography key={day.getDay()} variant="caption" color="text.secondary" sx={{ p: 1, fontWeight: 700 }}>
              {day.toLocaleDateString(undefined, { weekday: 'short' })}
            </Typography>
          ))}
        </Box>
        {/* A month grid on wide screens; a list of the days that have tasks on narrow ones. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(7, minmax(0, 1fr))' } }}>
          {days.map((day) => {
            const key = toDateKey(day)
            const entries = byDay.get(key) ?? []
            return (
              <Box
                key={key}
                sx={{ minHeight: { md: 104 }, p: 0.75, borderTop: '1px solid', borderLeft: { md: '1px solid' }, borderColor: 'divider', opacity: inMonth(day) ? 1 : 0.5, display: { xs: entries.length && inMonth(day) ? 'block' : 'none', md: 'block' } }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700, px: 0.5, borderRadius: '6px', ...(key === todayKey ? { bgcolor: 'primary.main', color: 'primary.contrastText' } : {}) }}>
                  {day.getDate()}
                  <Box component="span" sx={{ display: { md: 'none' } }}> {day.toLocaleDateString(undefined, { weekday: 'short', month: 'short' })}</Box>
                </Typography>
                <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                  {entries.map((task) => (
                    <Box
                      key={task.uuid}
                      component={RouterLink}
                      to={`/tasks/${task.reference}`}
                      title={`${task.reference} ${task.name}`}
                      sx={{ display: 'block', px: 0.75, py: 0.25, borderRadius: '6px', fontSize: 12, textDecoration: task.is_done ? 'line-through' : 'none', color: !task.is_done && key < todayKey ? 'error.main' : 'text.primary', bgcolor: 'action.selected', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {task.name}
                    </Box>
                  ))}
                </Stack>
              </Box>
            )
          })}
        </Box>
      </Paper>
    </Stack>
  )
}
