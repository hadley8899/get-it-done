import { Button, Stack } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { BoardsTable } from '@/components/boards/BoardsTable'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { useActiveWorkspace } from '@/hooks/useActiveWorkspace'
import { notifyError } from '@/services/toastService'
import { fetchBoards } from '@/services/boardService'
import type { Board } from '@/types/board'

export function BoardsPage() {
  const navigate = useNavigate()
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const activeWorkspace = useActiveWorkspace()
  const [showArchived, setShowArchived] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadBoards() {
      setLoading(true)

      if (!activeWorkspace?.uuid) {
        setBoards([])
        setLoading(false)
        return
      }

      try {
        const boardData = await fetchBoards(activeWorkspace.uuid, showArchived)

        if (isMounted) {
          setBoards(boardData)
        }
      } catch {
        notifyError('Failed to load boards.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadBoards()

    return () => {
      isMounted = false
    }
  }, [activeWorkspace?.uuid, showArchived])

  return (
    <Stack spacing={3}>
      <PageHeader
        compact
        title="Boards"
        description={activeWorkspace?.name ? `All boards in ${activeWorkspace.name}.` : undefined}
        actions={
          <>
            <Button onClick={() => setShowArchived((value) => !value)} disabled={!activeWorkspace?.uuid}>
              {showArchived ? 'Show current boards' : 'Show archived'}
            </Button>
            <Button component={RouterLink} to="/boards/board-templates" variant="outlined">
              Board templates
            </Button>
            <Button component={RouterLink} to="/boards/create" variant="contained" disabled={!activeWorkspace?.uuid}>
              Create board
            </Button>
          </>
        }
      />

      {!activeWorkspace?.uuid ? (
        <EmptyState
          title="No active workspace"
          description="Select a workspace from the top bar before working with boards."
          actionLabel="Go to workspaces"
          onAction={() => navigate('/workspaces')}
        />
      ) : loading ? (
        <EmptyState title="Loading boards" description="Fetching boards for this workspace." />
      ) : boards.length === 0 && showArchived ? (
        <EmptyState title="No archived boards" description="Boards you archive from their settings appear here." />
      ) : boards.length === 0 ? (
        <EmptyState
          title="No boards yet"
          description="Create the first board for this workspace to start building lists and tasks."
          actionLabel="Create board"
          onAction={() => navigate('/boards/create')}
        />
      ) : (
        <BoardsTable boards={boards} workspaceUuid={activeWorkspace.uuid} />
      )}
    </Stack>
  )
}
