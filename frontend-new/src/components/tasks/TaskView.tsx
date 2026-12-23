import { Alert, Box, Breadcrumbs, Button, CircularProgress, Divider, IconButton, Link, ListItemIcon, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material'
import { ArchiveOutlined, CloseRounded, DeleteOutlineRounded, LinkRounded, MoreHorizRounded, OpenInFullRounded } from '@mui/icons-material'
import { useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { TaskAttachments } from '@/components/tasks/TaskAttachments'
import { TaskChecklist } from '@/components/tasks/TaskChecklist'
import { TaskHistory } from '@/components/tasks/TaskHistory'
import { TaskLinks } from '@/components/tasks/TaskLinks'
import { TaskComments } from '@/components/tasks/TaskComments'
import { TaskDescription } from '@/components/tasks/TaskDescription'
import { TaskSidePanel } from '@/components/tasks/TaskSidePanel'
import { TaskTitle } from '@/components/tasks/TaskTitle'
import type { TaskDetailsState } from '@/hooks/useTaskDetails'
import { notifyError, notifySuccess } from '@/services/toastService'

/**
 * Jira-style issue layout: content on the left, status and details on the right.
 * Every field saves on its own, so there is no edit mode and no save button.
 */
export function TaskView({
  state,
  onOpenBoard,
  onOpenFullPage,
  onClose,
  onDeleted,
}: {
  state: TaskDetailsState
  onOpenBoard?: () => void
  onOpenFullPage?: () => void
  onClose?: () => void
  onDeleted: () => void
}) {
  const { user } = useAuth()
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { task } = state

  if (state.loading && !task) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 320 }}>
        <CircularProgress aria-label="Loading task" />
      </Box>
    )
  }

  if (!task) {
    return (
      <Stack spacing={1} sx={{ p: 4 }}>
        <Typography variant="h6">Task unavailable</Typography>
        <Typography color="text.secondary">It may have been deleted, or you may not have access to its workspace.</Typography>
      </Stack>
    )
  }

  const copyLink = () => {
    const url = new URL(`/tasks/${task.reference}`, window.location.origin)
    void navigator.clipboard.writeText(url.href)
      .then(() => notifySuccess('Link copied.'))
      .catch(() => notifyError('Could not copy the link.'))
  }

  return (
    <Stack sx={{ minHeight: 0 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: { xs: 2, md: 3 }, py: 1.5 }}>
        <Breadcrumbs sx={{ flex: 1, minWidth: 0, fontSize: 14 }}>
          {onOpenBoard ? (
            <Link component="button" underline="hover" color="text.secondary" onClick={onOpenBoard} sx={{ fontSize: 14 }}>
              {task.board.name}
            </Link>
          ) : (
            <Typography color="text.secondary" sx={{ fontSize: 14 }}>{task.board.name}</Typography>
          )}
          <Typography color="text.secondary" sx={{ fontSize: 14, fontWeight: 600 }}>{task.reference}</Typography>
        </Breadcrumbs>
        {state.savingField ? <CircularProgress size={16} aria-label="Saving" /> : null}
        <Tooltip title="Copy link" arrow>
          <IconButton size="small" onClick={copyLink} aria-label="Copy link"><LinkRounded fontSize="small" /></IconButton>
        </Tooltip>
        {onOpenFullPage ? (
          <Tooltip title="Open full page" arrow>
            <IconButton size="small" onClick={onOpenFullPage} aria-label="Open full page"><OpenInFullRounded fontSize="small" /></IconButton>
          </Tooltip>
        ) : null}
        <Tooltip title="More actions" arrow>
          <IconButton size="small" onClick={(event) => setMenuAnchor(event.currentTarget)} aria-label="More actions">
            <MoreHorizRounded fontSize="small" />
          </IconButton>
        </Tooltip>
        {onClose ? (
          <Tooltip title="Close" arrow>
            <IconButton size="small" onClick={onClose} aria-label="Close"><CloseRounded fontSize="small" /></IconButton>
          </Tooltip>
        ) : null}
      </Stack>
      <Divider />

      {task.archived_at ? (
        <Alert severity="info" action={<Button size="small" color="inherit" onClick={() => void state.setArchived(false)}>Restore</Button>} sx={{ borderRadius: 0 }}>
          This task is archived. It is hidden from boards and lists.
        </Alert>
      ) : null}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 320px' },
          gap: { xs: 3, md: 4 },
          px: { xs: 2, md: 3 },
          py: 3,
        }}
      >
        <Stack spacing={3} sx={{ minWidth: 0 }}>
          <TaskTitle value={task.name} onSave={(name) => void state.saveField({ name })} />
          <TaskDescription value={task.description ?? ''} onSave={(description) => state.saveField({ description })} />
          <TaskAttachments
            taskUuid={task.uuid}
            attachments={task.attachments ?? []}
            onUpload={state.uploadAttachments}
            onDelete={state.removeAttachment}
          />
          <TaskChecklist items={task.checklist ?? []} onAdd={state.addItem} onToggle={state.toggleItem} onRemove={state.removeItem} />
          <TaskLinks links={task.links ?? []} onAdd={state.addLink} onRemove={state.removeLink} />
          <Divider />
          <TaskComments
            comments={task.comments ?? []}
            currentUser={user}
            onAdd={state.addComment}
            onEdit={state.editComment}
            onDelete={state.removeComment}
          />
          <TaskHistory taskUuid={task.uuid} version={task.updated_at} />
        </Stack>
        <Box sx={{ order: { xs: -1, md: 0 } }}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 16 } }}>
            <TaskSidePanel task={task} lists={state.lists} members={state.members} saving={state.savingField !== null} onSave={(patch) => void state.saveField(patch)} onLabels={state.setLabels} />
          </Box>
        </Box>
      </Box>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem
          onClick={() => {
            setMenuAnchor(null)
            void state.setArchived(!task.archived_at)
          }}
        >
          <ListItemIcon><ArchiveOutlined fontSize="small" /></ListItemIcon>
          {task.archived_at ? 'Restore from archive' : 'Archive task'}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMenuAnchor(null)
            setConfirmDelete(true)
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon><DeleteOutlineRounded fontSize="small" color="error" /></ListItemIcon>
          Delete task
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${task.reference}?`}
        description="The task, its comments and attachments will be deleted."
        confirmLabel="Delete"
        confirmColor="error"
        isLoading={deleting}
        onClose={() => !deleting && setConfirmDelete(false)}
        onConfirm={async () => {
          setDeleting(true)
          try {
            await state.remove()
            setConfirmDelete(false)
            onDeleted()
          } catch {
            notifyError('Could not delete the task.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </Stack>
  )
}
