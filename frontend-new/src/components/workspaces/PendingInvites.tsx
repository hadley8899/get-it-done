import { Alert, Button, Divider, Paper, Stack, Typography } from '@mui/material'
import { MailOutlineRounded } from '@mui/icons-material'
import type { WorkspaceInvite } from '@/types/workspace'

/**
 * Invitations to other workspaces, answered in place at the top of the workspaces page.
 */
export function PendingInvites({
  invites,
  pendingInviteUuid,
  needsVerification,
  onAccept,
  onDecline,
}: {
  invites: WorkspaceInvite[]
  pendingInviteUuid: string | null
  needsVerification: boolean
  onAccept: (invite: WorkspaceInvite) => void
  onDecline: (invite: WorkspaceInvite) => void
}) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none', borderColor: 'primary.light' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2, py: 1.25 }}>
        <MailOutlineRounded fontSize="small" color="primary" />
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          {invites.length === 1 ? 'You have been invited to a workspace' : `You have ${invites.length} workspace invitations`}
        </Typography>
      </Stack>
      {needsVerification ? (
        <Alert severity="info" sx={{ mx: 2, mb: 1.5 }}>
          Verify your email address (check your inbox), then come back here to accept.
        </Alert>
      ) : null}
      {invites.map((invite) => {
        const busy = pendingInviteUuid === invite.uuid
        return (
          <Stack key={invite.uuid}>
            <Divider />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, px: 2, py: 1.25 }}>
              <Stack sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{invite.workspace.name}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  Invited by {invite.user.name}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1}>
                <Button size="small" variant="contained" disabled={busy} onClick={() => onAccept(invite)}>
                  {busy ? 'Joining…' : 'Accept'}
                </Button>
                <Button size="small" color="inherit" disabled={busy} onClick={() => onDecline(invite)}>
                  Decline
                </Button>
              </Stack>
            </Stack>
          </Stack>
        )
      })}
    </Paper>
  )
}
