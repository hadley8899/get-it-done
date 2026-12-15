import { Button, Grid, Stack } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useAuth } from '@/auth/AuthContext'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { SectionCard } from '@/components/SectionCard'
import { notifyError, notifySuccess } from '@/services/toastService'
import {
  deleteWorkspace,
  fetchWorkspaceInvites,
  fetchWorkspaces,
  getStoredActiveWorkspace,
  setStoredActiveWorkspace,
} from '@/services/workspaceService'
import type { Workspace } from '@/types/workspace'
import { WorkspaceCard } from '@/components/workspaces/WorkspaceCard'
import { InviteWorkspaceMemberDialog } from '@/components/workspaces/InviteWorkspaceMemberDialog'

export function WorkspacesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [inviteCount, setInviteCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pendingDeleteUuid, setPendingDeleteUuid] = useState<string | null>(null)
  const [workspaceToDelete, setWorkspaceToDelete] = useState<Workspace | null>(null)
  const [workspaceToInvite, setWorkspaceToInvite] = useState<Workspace | null>(null)
  const [activeWorkspaceUuid, setActiveWorkspaceUuid] = useState<string | null>(() => getStoredActiveWorkspace()?.uuid ?? null)

  useEffect(() => {
    let isMounted = true

    async function loadPage() {
      try {
        const [workspaceData, inviteData] = await Promise.all([fetchWorkspaces(), fetchWorkspaceInvites()])

        if (!isMounted) {
          return
        }

        setWorkspaces(workspaceData)
        setInviteCount(inviteData.length)

        const storedActive = getStoredActiveWorkspace()
        if (storedActive && workspaceData.some((workspace) => workspace.uuid === storedActive.uuid)) {
          setActiveWorkspaceUuid(storedActive.uuid)
        } else {
          setActiveWorkspaceUuid(null)
          setStoredActiveWorkspace(null)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadPage()

    return () => {
      isMounted = false
    }
  }, [])

  const handleSelectWorkspace = (workspace: Workspace) => {
    setActiveWorkspaceUuid(workspace.uuid)
    setStoredActiveWorkspace(workspace)
    notifySuccess('Workspace selected successfully.')
  }

  const handleDeleteWorkspace = (workspace: Workspace) => {
    setWorkspaceToDelete(workspace)
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Workspaces"
        description="Switch workspace, manage members and invite people."
        actions={
          <>
            <Button component={RouterLink} to="/workspaces/invites" variant="outlined">
              Received invites ({inviteCount})
            </Button>
            <Button component={RouterLink} to="/workspaces/create" variant="contained">
              Add workspace
            </Button>
          </>
        }
      />

      <SectionCard title="Your workspaces" description="Select an active workspace, edit its settings, or remove it.">
        {loading ? (
          <EmptyState title="Loading workspaces" description="One moment while your workspaces load." />
        ) : workspaces.length === 0 ? (
          <EmptyState
            title="No workspaces yet"
            description="Create your first workspace to start organising boards and knowledge."
            actionLabel="Create workspace"
            onAction={() => navigate('/workspaces/create')}
          />
        ) : (
          <Grid container spacing={2.5}>
            {workspaces.map((workspace) => {
              const isOwner = user !== null && workspace.user?.uuid === user.uuid

              return (
                <Grid key={workspace.uuid} size={{ xs: 12, md: 6, lg: 4 }}>
                  <WorkspaceCard
                    workspace={workspace}
                    isActive={workspace.uuid === activeWorkspaceUuid}
                    isDeleting={pendingDeleteUuid === workspace.uuid}
                    onSelect={handleSelectWorkspace}
                    onDelete={isOwner ? handleDeleteWorkspace : undefined}
                    onInvite={isOwner ? setWorkspaceToInvite : undefined}
                  />
                </Grid>
              )
            })}
          </Grid>
        )}
      </SectionCard>

      {workspaceToInvite ? (
        <InviteWorkspaceMemberDialog workspace={workspaceToInvite} onClose={() => setWorkspaceToInvite(null)} />
      ) : null}

      <ConfirmDialog
        open={workspaceToDelete !== null}
        title="Delete workspace?"
        description={
          workspaceToDelete
            ? `This will permanently delete "${workspaceToDelete.name}" and its related records.`
            : ''
        }
        confirmLabel="Delete workspace"
        confirmColor="error"
        isLoading={workspaceToDelete !== null && pendingDeleteUuid === workspaceToDelete.uuid}
        onClose={() => {
          if (!pendingDeleteUuid) {
            setWorkspaceToDelete(null)
          }
        }}
        onConfirm={() => {
          if (!workspaceToDelete) {
            return
          }

          setPendingDeleteUuid(workspaceToDelete.uuid)

          void deleteWorkspace(workspaceToDelete.uuid)
            .then(() => {
              const nextWorkspaces = workspaces.filter((item) => item.uuid !== workspaceToDelete.uuid)
              setWorkspaces(nextWorkspaces)

              if (activeWorkspaceUuid === workspaceToDelete.uuid) {
                setActiveWorkspaceUuid(null)
                setStoredActiveWorkspace(null)
              }

              notifySuccess('Workspace deleted successfully.')
              setWorkspaceToDelete(null)
            })
            .catch(() => {
              notifyError('Failed to delete the workspace.')
            })
            .finally(() => {
              setPendingDeleteUuid(null)
            })
        }}
      />
    </Stack>
  )
}
