import { Button, CircularProgress, Divider, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import remarkGfm from 'remark-gfm'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { SectionCard } from '@/components/SectionCard'
import { downloadTaskAttachmentContent, fetchTaskDetails } from '@/services/boardService'
import { notifyError, notifySuccess } from '@/services/toastService'
import { fetchWorkspace, setStoredActiveWorkspace } from '@/services/workspaceService'
import type { TaskAttachment, TaskDetails } from '@/types/task'

export function TaskDetailsPage() {
  const { reference = '' } = useParams()
  return <TaskDetailsView key={reference} reference={reference} />
}

function TaskDetailsView({ reference }: { reference: string }) {
  const navigate = useNavigate()
  const [task, setTask] = useState<TaskDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [opening, setOpening] = useState(false)
  const [downloading, setDownloading] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    void fetchTaskDetails(reference)
      .then((details) => { if (current) setTask(details) })
      .catch(() => { /* The empty state handles unavailable tasks. */ })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [reference])

  if (loading) return <CircularProgress aria-label="Loading task" />
  if (!task) return <EmptyState title="Task unavailable" description="Check the reference and your workspace access." />

  const openBoard = async () => {
    setOpening(true)
    try {
      setStoredActiveWorkspace(await fetchWorkspace(task.workspace_uuid))
      navigate('/boards/' + task.board.uuid)
    } catch {
      notifyError('Could not open the task board.')
    } finally {
      setOpening(false)
    }
  }

  const download = async (attachment: TaskAttachment) => {
    setDownloading(attachment.uuid)
    try {
      const blob = await downloadTaskAttachmentContent(task.uuid, attachment.uuid)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = attachment.original_name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch {
      notifyError('Could not download the attachment.')
    } finally {
      setDownloading(null)
    }
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 1100, width: '100%', mx: 'auto' }}>
      <PageHeader
        eyebrow={task.reference}
        title={task.name}
        description={task.board.name + ' / ' + task.list_name}
        actions={
          <>
            <Button variant="outlined" onClick={() => {
              const url = new URL('/tasks/' + task.reference, window.location.origin)
              void navigator.clipboard.writeText(url.href)
                .then(() => notifySuccess('Task link copied.'))
                .catch(() => notifyError('Could not copy the link.'))
            }}>
              Copy link
            </Button>
            <Button onClick={() => void openBoard()} disabled={opening}>Open board</Button>
          </>
        }
      />
      <SectionCard title="Details">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Typography>Assigned to: {task.assigned_to?.name ?? 'Unassigned'}</Typography>
          <Typography>Hours worked: {task.hours_worked ?? 0}</Typography>
        </Stack>
        <Divider />
        <Stack sx={{ overflowWrap: 'anywhere', '& pre': { overflowX: 'auto' }, '& img': { maxWidth: '100%' } }}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{task.description || '*No description*'}</ReactMarkdown>
        </Stack>
      </SectionCard>
      <SectionCard title="Attachments">
        {task.attachments.length ? task.attachments.map((attachment) => (
          <Button
            key={attachment.uuid}
            onClick={() => void download(attachment)}
            disabled={downloading !== null}
            sx={{ alignSelf: 'flex-start', textAlign: 'left' }}
          >
            {attachment.original_name}
          </Button>
        )) : <Typography color="text.secondary">No attachments.</Typography>}
      </SectionCard>
      <SectionCard title="Comments">
        {task.comments.length ? task.comments.map((comment) => (
          <Stack key={comment.uuid} spacing={0.5}>
            <Typography variant="subtitle2">{comment.user?.name}</Typography>
            <Typography variant="caption" color="text.secondary">{new Date(comment.created_at).toLocaleString()}</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{comment.comment}</Typography>
          </Stack>
        )) : <Typography color="text.secondary">No comments.</Typography>}
      </SectionCard>
      <Button component={RouterLink} to="/workspaces" sx={{ alignSelf: 'flex-start' }}>All workspaces</Button>
    </Stack>
  )
}
