import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'
import { useForm } from 'react-hook-form'
import { notifySuccess } from '@/services/toastService'
import { sendWorkspaceInvite } from '@/services/workspaceService'
import type { Workspace } from '@/types/workspace'

export function InviteWorkspaceMemberDialog({ workspace, onClose }: { workspace: Workspace; onClose: () => void }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{ email: string }>({
    defaultValues: { email: '' },
  })

  return (
    <Dialog open fullWidth maxWidth="xs" onClose={isSubmitting ? undefined : onClose} aria-labelledby="workspace-invite-title">
      <form
        onSubmit={handleSubmit(async ({ email }) => {
          try {
            await sendWorkspaceInvite(workspace.uuid, email.trim())
            notifySuccess('Workspace invitation sent.')
            onClose()
          } catch {
            // The API client displays server errors and the form stays open for retry.
          }
        })}
      >
        <DialogTitle id="workspace-invite-title">Invite people to {workspace.name}</DialogTitle>
        <DialogContent>
          <TextField
            {...register('email')}
            label="Email address"
            type="email"
            autoComplete="email"
            autoFocus
            fullWidth
            required
            disabled={isSubmitting}
            margin="dense"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send invitation'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
