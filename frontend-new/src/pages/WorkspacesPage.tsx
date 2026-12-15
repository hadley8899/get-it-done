import { Box, Button, CircularProgress, Stack } from '@mui/material'
import { AddRounded } from '@mui/icons-material'
import { useCallback, useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { InviteWorkspaceMemberDialog } from '@/components/workspaces/InviteWorkspaceMemberDialog'
import { PendingInvites } from '@/components/workspaces/PendingInvites'
import { WorkspacesTable } from '@/components/workspaces/WorkspacesTable'
import { notifyError, notifySuccess } from '@/services/toastService'
import {
  acceptWorkspaceInvite,
  deleteWorkspace,
  fetchWorkspaceInvites,
  fetchWorkspaces,
  getStoredActiveWorkspace,
  rejectWorkspaceInvite,
  setStoredActiveWorkspace,
} from '@/services/workspaceService'
import type { Workspace, WorkspaceInvite } from '@/types/workspace'

export function WorkspacesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [invites, setInvites] = useState<WorkspaceInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingInviteUuid, setPendingInviteUuid] = useState<string | null>(null)
  const [workspaceToDelete, setWorkspaceToDelete] = useState<Workspace | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [workspaceToInvite, setWorkspaceToInvite] = useState<Workspace | null>(null)
  const [activeWorkspaceUuid, setActiveWorkspaceUuid] = useState<string | null>(() => getStoredActiveWorkspace()?.uuid ?? null)

  const reloadWorkspaces = useCallback(async () => {
    const workspaceData = await fetchWorkspaces()
    setWorkspaces(workspaceData)
    const storedActive = getStoredActiveWorkspace()
    if (storedActive && !workspaceData.some((workspace) => workspace.uuid === storedActive.uuid)) {
      setActiveWorkspaceUuid(null)
      setStoredActiveWorkspace(null)
    }
  }, [])

  useEffect(() => {
    let current = true
    void Promise.all([fetchWorkspaces(), fetchWorkspaceInvites().catch(() => [] as WorkspaceInvite[])])
      .then(([workspaceData, inviteData]) => {
        if (!current) return
        setWorkspaces(workspaceData)
        setInvites(inviteData)
        const storedActive = getStoredActiveWorkspace()
        if (storedActive && !workspaceData.some((workspace) => workspace.uuid === storedActive.uuid)) {
          setActiveWorkspaceUuid(null)
          setStoredActiveWorkspace(null)
        }
      })
      .catch(() => notifyError('Failed to load workspaces.'))
      .finally(() => {
        if (current) setLoading(false)
      })
    return () => {
      current = false
    }
  }, [])

  const openWorkspace = (workspace: Workspace) => {
    setActiveWorkspaceUuid(workspace.uuid)
    setStoredActiveWorkspace(workspace)
    navigate('/boards')
  }

  const answerInvite = async (invite: WorkspaceInvite, accept: boolean) => {
    setPendingInviteUuid(invite.uuid)
    try {
      if (accept) {
        await acceptWorkspaceInvite(invite.uuid)
        await reloadWorkspaces()
        notifySuccess(`You joined ${invite.workspace.name}.`)
      } else {
        await rejectWorkspaceInvite(invite.uuid)
        notifySuccess('Invite declined.')
      }
      setInvites((currentInvites) => currentInvites.filter((entry) => entry.uuid !== invite.uuid))
    } catch {
      if (!accept) notifyError('Failed to decline the invite.')
    } finally {
      setPendingInviteUuid(null)
    }
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 1200, mx: 'auto' }}>
      <PageHeader
        compact
        title="Workspaces"
        description="Each workspace has its own boards, knowledgebase and people. Click one to open its boards."
        actions={
          <Button component={RouterLink} to="/workspaces/create" variant="contained" startIcon={<AddRounded />}>
            New workspace
          </Button>
        }
      />

      {invites.length > 0 ? (
        <PendingInvites
          invites={invites}
          pendingInviteUuid={pendingInviteUuid}
          needsVerification={Boolean(user && !user.is_verified)}
          onAccept={(invite) => void answerInvite(invite, true)}
          onDecline={(invite) => void answerInvite(invite, false)}
        />
      ) : null}

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <CircularProgress aria-label="Loading workspaces" />
        </Box>
      ) : workspaces.length === 0 ? (
        <EmptyState
          title="No workspaces yet"
          description="Create your first workspace to start organising boards and knowledge."
          actionLabel="Create workspace"
          onAction={() => navigate('/workspaces/create')}
        />
      ) : (
        <WorkspacesTable
          workspaces={workspaces}
          activeWorkspaceUuid={activeWorkspaceUuid}
          currentUserUuid={user?.uuid}
          onOpen={openWorkspace}
          onInvite={setWorkspaceToInvite}
          onDelete={setWorkspaceToDelete}
        />
      )}

      {workspaceToInvite ? (
        <InviteWorkspaceMemberDialog workspace={workspaceToInvite} onClose={() => setWorkspaceToInvite(null)} />
      ) : null}

      <ConfirmDialog
        open={workspaceToDelete !== null}
        title={`Delete ${workspaceToDelete?.name ?? 'workspace'}?`}
        description="Its boards, tasks and knowledgebase will be deleted for everyone in it."
        confirmLabel="Delete workspace"
        confirmColor="error"
        isLoading={deleting}
        onClose={() => !deleting && setWorkspaceToDelete(null)}
        onConfirm={async () => {
          if (!workspaceToDelete) return
          setDeleting(true)
          try {
            await deleteWorkspace(workspaceToDelete.uuid)
            setWorkspaces((current) => current.filter((item) => item.uuid !== workspaceToDelete.uuid))
            if (activeWorkspaceUuid === workspaceToDelete.uuid) {
              setActiveWorkspaceUuid(null)
              setStoredActiveWorkspace(null)
            }
            notifySuccess('Workspace deleted.')
            setWorkspaceToDelete(null)
          } catch {
            notifyError('Failed to delete the workspace.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </Stack>
  )
}
