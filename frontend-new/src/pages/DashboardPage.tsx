import { Alert, Box, Button, CircularProgress, Divider, Paper, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { AssignedTasks } from '@/components/dashboard/AssignedTasks'
import { TaskRow } from '@/components/dashboard/TaskRow'
import { fetchMyWork } from '@/services/myWorkService'
import { notifyError } from '@/services/toastService'
import { fetchWorkspaceInvites } from '@/services/workspaceService'
import type { MyWork } from '@/types/task'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const { user } = useAuth()
  const [work, setWork] = useState<MyWork | null>(null)
  const [inviteCount, setInviteCount] = useState(0)

  useEffect(() => {
    let current = true
    const load = () => fetchMyWork().then((data) => current && setWork(data))
    const captured = () => void load().catch(() => undefined)
    window.addEventListener('task:captured', captured)
    void load()
      .catch(() => {
        if (current) {
          setWork({ assigned: [], done: [], done_count: 0, recent: [] })
          notifyError('Could not load your work.')
        }
      })
    void fetchWorkspaceInvites()
      .then((invites) => current && setInviteCount(invites.length))
      .catch(() => undefined)
    return () => {
      current = false
      window.removeEventListener('task:captured', captured)
    }
  }, [])

  const firstName = user?.name?.split(' ')[0]

  return (
    <Stack spacing={3} sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Stack spacing={0.5}>
        <Typography variant="h1" sx={{ fontSize: { xs: '1.5rem', md: '1.75rem' } }}>
          {greeting()}{firstName ? `, ${firstName}` : ''}
        </Typography>
        <Typography color="text.secondary">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        </Typography>
      </Stack>

      {inviteCount > 0 ? (
        <Alert
          severity="info"
          action={<Button component={RouterLink} to="/workspaces/invites" size="small" color="inherit">View</Button>}
          sx={{ borderRadius: '8px', alignItems: 'center' }}
        >
          You have {inviteCount} pending workspace invite{inviteCount === 1 ? '' : 's'}.
        </Alert>
      ) : null}

      {work === null ? (
        <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 240 }}>
          <CircularProgress aria-label="Loading your work" />
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 3fr) minmax(0, 2fr)' }, gap: 3, alignItems: 'start' }}>
          <AssignedTasks tasks={work.assigned} done={work.done} doneCount={work.done_count} />
          <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, px: 2, py: 1.5 }}>Recently updated</Typography>
            <Divider />
            {work.recent.length === 0 ? (
              <Typography color="text.secondary" sx={{ px: 2, py: 3 }}>No activity yet.</Typography>
            ) : (
              <Stack sx={{ p: 1 }}>
                {work.recent.map((task) => (
                  <TaskRow key={task.uuid} task={task} showStatus showAssignee showUpdated />
                ))}
              </Stack>
            )}
          </Paper>
        </Box>
      )}
    </Stack>
  )
}
