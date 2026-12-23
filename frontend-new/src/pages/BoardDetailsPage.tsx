import { Box, CircularProgress, Stack } from '@mui/material'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArchivedTasksDialog } from '@/components/boards/ArchivedTasksDialog'
import { AddBoardColumn } from '@/components/boards/AddBoardColumn'
import { BoardColumn } from '@/components/boards/BoardColumn'
import { BoardSettingsDialog } from '@/components/boards/BoardSettingsDialog'
import { BoardTaskCardBody } from '@/components/boards/BoardTaskCard'
import { CompletedTasksDialog } from '@/components/boards/CompletedTasksDialog'
import { BoardToolbar, UNASSIGNED_FILTER } from '@/components/boards/BoardToolbar'
import { boardBackgroundCss } from '@/components/boards/boardBackgrounds'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { TaskDialog } from '@/components/tasks/TaskDialog'
import { isOverdue } from '@/components/tasks/dueDate'
import { useActiveWorkspace } from '@/hooks/useActiveWorkspace'
import { MIN_BACKGROUND_WIDTH, useBoardCoverImage } from '@/hooks/useBoardCover'
import { useBoardDragAndDrop, type TaskMove } from '@/hooks/useBoardDragAndDrop'
import { getStoredUser } from '@/services/authService'
import {
  createBoardList,
  createTask,
  deleteBoard,
  deleteBoardList,
  fetchBoard,
  fetchBoardListsWithTasks,
  moveTask,
  reorderBoardLists,
  reorderTasksInList,
  updateBoard,
  updateBoardList,
} from '@/services/boardService'
import { forgetLastBoard, rememberLastBoard } from '@/services/lastBoardService'
import { archiveColumnTasks, setBoardArchived } from '@/services/taskService'
import { notifyError, notifySuccess } from '@/services/toastService'
import { fetchWorkspaceMembers } from '@/services/workspaceService'
import type { Board, BoardList, BoardTask } from '@/types/board'
import { DEFAULT_TASK_PRIORITY, type Label, type TaskPriority } from '@/types/task'
import type { Workspace, WorkspaceMember } from '@/types/workspace'

function matchesFilters(task: BoardTask, search: string, assignees: string[], priority: TaskPriority | '') {
  if (assignees.length > 0) {
    const key = task.assigned_to?.uuid ?? UNASSIGNED_FILTER
    if (!assignees.includes(key)) {
      return false
    }
  }
  if (priority && (task.priority ?? DEFAULT_TASK_PRIORITY) !== priority) return false
  const term = search.trim().toLowerCase()
  return !term || `${task.reference} ${task.name}`.toLowerCase().includes(term)
}

export function BoardDetailsPage() {
  const { uuid = '' } = useParams()
  const navigate = useNavigate()
  const activeWorkspace = useActiveWorkspace()

  if (!activeWorkspace?.uuid) {
    return (
      <EmptyState
        title="No active workspace"
        description="Select a workspace before opening a board."
        actionLabel="Go to workspaces"
        onAction={() => navigate('/workspaces')}
      />
    )
  }

  return <BoardView key={`${activeWorkspace.uuid}:${uuid}`} uuid={uuid} activeWorkspace={activeWorkspace} />
}

function BoardView({ uuid, activeWorkspace }: { uuid: string; activeWorkspace: Workspace }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const workspaceUuid = activeWorkspace.uuid
  const currentUser = useMemo(() => getStoredUser(), [])
  const canEditBoardDetails = !activeWorkspace.user?.uuid || !currentUser?.uuid || activeWorkspace.user.uuid === currentUser.uuid

  const [board, setBoard] = useState<Board | null>(null)
  const [boardLists, setBoardLists] = useState<BoardList[]>([])
  const [listsVersion, setListsVersion] = useState(0)
  const [completedListUuid, setCompletedListUuid] = useState<string | null>(null)
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState<string[]>([])
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [deletingBoard, setDeletingBoard] = useState(false)
  const [listToDelete, setListToDelete] = useState<BoardList | null>(null)
  const [deletingList, setDeletingList] = useState(false)
  const openTaskReference = searchParams.get('task')
  const [labelFilter, setLabelFilter] = useState('')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [archivedOpen, setArchivedOpen] = useState(false)
  const [listToArchive, setListToArchive] = useState<BoardList | null>(null)
  const [archiving, setArchiving] = useState(false)

  const cover = useBoardCoverImage(workspaceUuid, uuid, board?.has_cover, board?.image ?? board?.updated_at)
  const coverIsSharp = cover !== null && cover.width >= MIN_BACKGROUND_WIDTH
  const background = board ? boardBackgroundCss(board, coverIsSharp ? cover.url : null) : null

  /** Refreshes the board without the full-page loading state, so edits don't flash. */
  const refreshLists = useCallback(async () => {
    try {
      setBoardLists(await fetchBoardListsWithTasks(workspaceUuid, uuid))
      setListsVersion((version) => version + 1)
    } catch {
      notifyError('Failed to refresh the board.')
    }
  }, [uuid, workspaceUuid])

  useEffect(() => {
    let current = true
    void Promise.all([fetchBoard(workspaceUuid, uuid), fetchBoardListsWithTasks(workspaceUuid, uuid)])
      .then(([boardData, lists]) => {
        if (!current) return
        setBoard(boardData)
        setBoardLists(lists)
      })
      .catch((error: { response?: { status?: number } }) => {
        if (!current) return
        if (error?.response?.status === 404) {
          forgetLastBoard(uuid)
          notifyError('Board not found in the selected workspace.')
          navigate('/boards')
        } else {
          notifyError('Failed to load the board.')
        }
      })
      .finally(() => {
        if (current) setLoading(false)
      })

    void fetchWorkspaceMembers(workspaceUuid)
      .then((data) => {
        if (current) setMembers(data)
      })
      .catch(() => undefined)

    return () => {
      current = false
    }
  }, [navigate, uuid, workspaceUuid])

  useEffect(() => {
    if (board) rememberLastBoard(uuid, activeWorkspace)
  }, [activeWorkspace, board, uuid])

  useEffect(() => {
    const captured = () => void refreshLists()
    window.addEventListener('task:captured', captured)
    return () => window.removeEventListener('task:captured', captured)
  }, [refreshLists])

  const persistMove = useCallback(async (move: TaskMove) => {
    try {
      if (move.kind === 'reorder') {
        await reorderTasksInList(workspaceUuid, uuid, move.listUuid, move.taskUuids)
      } else {
        await moveTask(workspaceUuid, uuid, {
          fromListUuId: move.fromListUuid,
          toListUuId: move.toListUuid,
          fromListUuIds: move.fromTaskUuids,
          toListUuIds: move.toTaskUuids,
        })
      }
    } catch {
      notifyError('Could not save the new position. Reloading the board.')
      await refreshLists()
    }
  }, [refreshLists, uuid, workspaceUuid])

  const dnd = useBoardDragAndDrop({ boardLists, setBoardLists, onPersist: persistMove })

  const visibleTasksByList = useMemo(() => {
    const result: Record<string, BoardTask[]> = {}
    for (const list of boardLists) {
      result[list.uuid] = list.tasks.filter((task) =>
        matchesFilters(task, search, assigneeFilter, priorityFilter)
        && (!labelFilter || task.labels?.some((label) => label.uuid === labelFilter))
        && (!overdueOnly || (!list.is_done && isOverdue(task.due_date))))
    }
    return result
  }, [assigneeFilter, boardLists, labelFilter, overdueOnly, priorityFilter, search])

  /** The labels in use on this board. */
  const boardLabels = useMemo(() => {
    const found = new Map<string, Label>()
    boardLists.forEach((list) => list.tasks.forEach((task) => task.labels?.forEach((label) => found.set(label.uuid, label))))
    return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [boardLists])

  const listToDeleteTaskCount = (listToDelete?.tasks.length ?? 0) + (listToDelete?.hidden_tasks_count ?? 0)

  const openTask = (reference: string | null) => {
    setSearchParams((params) => {
      if (reference) params.set('task', reference)
      else params.delete('task')
      return params
    })
  }

  const handleCreateTask = async (listUuid: string, name: string, priority: TaskPriority) => {
    try {
      await createTask(workspaceUuid, uuid, listUuid, { name, description: '', points: null, priority, assigned_to: '' })
      await refreshLists()
    } catch {
      notifyError('Could not create the task.')
      throw new Error('create failed')
    }
  }

  const handleCreateList = async (name: string) => {
    try {
      await createBoardList(workspaceUuid, uuid, { name })
      await refreshLists()
    } catch (error) {
      notifyError('Could not add the column.')
      throw error
    }
  }

  const handleRenameList = async (listUuid: string, name: string) => {
    setBoardLists((lists) => lists.map((list) => (list.uuid === listUuid ? { ...list, name } : list)))
    try {
      await updateBoardList(workspaceUuid, uuid, listUuid, { name })
    } catch {
      notifyError('Could not rename the column.')
      await refreshLists()
    }
  }

  const handleMoveList = async (listUuid: string, direction: -1 | 1) => {
    const index = boardLists.findIndex((list) => list.uuid === listUuid)
    const target = index + direction
    if (index === -1 || target < 0 || target >= boardLists.length) return
    const reordered = [...boardLists]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    setBoardLists(reordered)
    try {
      await reorderBoardLists(workspaceUuid, uuid, reordered.map((list) => list.uuid))
    } catch {
      notifyError('Could not move the column.')
      await refreshLists()
    }
  }

  if (loading || !board) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 320 }}>
        {loading ? <CircularProgress aria-label="Loading board" /> : null}
      </Box>
    )
  }

  return (
    <Stack
      sx={{
        // Break out of the shell padding so the board (and its background) fills the viewport.
        mx: { xs: -2, md: -4 },
        mt: { xs: -4, md: -5 },
        mb: { xs: -3, md: -4 },
        height: { xs: 'calc(100vh - 56px)', md: 'calc(100vh - 60px)' },
        background: background ?? undefined,
        overflow: 'hidden',
      }}
    >
      <BoardToolbar
        boardName={board.name}
        workspaceName={activeWorkspace.name}
        search={search}
        onSearchChange={setSearch}
        members={members}
        assigneeFilter={assigneeFilter}
        onToggleAssignee={(key) =>
          setAssigneeFilter((current) => (current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key]))
        }
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        onClearFilters={() => {
          setSearch('')
          setAssigneeFilter([])
          setPriorityFilter('')
          setLabelFilter('')
          setOverdueOnly(false)
        }}
        labels={boardLabels}
        labelFilter={labelFilter}
        onLabelFilterChange={setLabelFilter}
        overdueOnly={overdueOnly}
        onToggleOverdue={() => setOverdueOnly((value) => !value)}
        onOpenArchived={() => setArchivedOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onBackground={Boolean(background)}
      />

      <DndContext
        sensors={dnd.sensors}
        collisionDetection={dnd.collisionDetection}
        onDragStart={dnd.onDragStart}
        onDragOver={dnd.onDragOver}
        onDragEnd={dnd.onDragEnd}
        onDragCancel={dnd.onDragCancel}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ flex: 1, minHeight: 0, overflowX: 'auto', px: { xs: 2, md: 3 }, pb: 2, pt: background ? 2 : 0.5, alignItems: 'flex-start' }}
        >
          {boardLists.map((list, index) => (
            <BoardColumn
              key={list.uuid}
              list={list}
              canMoveLeft={index > 0}
              canMoveRight={index < boardLists.length - 1}
              onRenameList={(listUuid, name) => void handleRenameList(listUuid, name)}
              onMoveList={(listUuid, direction) => void handleMoveList(listUuid, direction)}
              onDeleteList={setListToDelete}
              visibleTasks={visibleTasksByList[list.uuid] ?? []}
              translucent={Boolean(background)}
              onOpenTask={(task) => openTask(task.reference)}
              onCreateTask={handleCreateTask}
              onViewCompleted={(column) => setCompletedListUuid(column.uuid)}
              onArchiveTasks={setListToArchive}
            />
          ))}
          <AddBoardColumn translucent={Boolean(background)} onCreate={handleCreateList} />
        </Stack>
        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
          {dnd.activeTask ? <Box sx={{ width: 272 }}><BoardTaskCardBody task={dnd.activeTask} isOverlay /></Box> : null}
        </DragOverlay>
      </DndContext>

      <ConfirmDialog
        open={listToDelete !== null}
        title={`Delete the ${listToDelete?.name ?? ''} column?`}
        description={
          listToDeleteTaskCount
            ? `Its ${listToDeleteTaskCount} task${listToDeleteTaskCount === 1 ? '' : 's'} will be deleted too.`
            : 'The column is empty.'
        }
        confirmLabel="Delete column"
        confirmColor="error"
        isLoading={deletingList}
        onClose={() => !deletingList && setListToDelete(null)}
        onConfirm={async () => {
          if (!listToDelete) return
          setDeletingList(true)
          try {
            await deleteBoardList(workspaceUuid, uuid, listToDelete.uuid)
            await refreshLists()
            setListToDelete(null)
          } catch {
            notifyError('Could not delete the column.')
          } finally {
            setDeletingList(false)
          }
        }}
      />

      <ConfirmDialog
        open={listToArchive !== null}
        title={`Archive everything in ${listToArchive?.name ?? ''}?`}
        description="The tasks are hidden, not deleted. You can restore them from Archived tasks."
        confirmLabel="Archive tasks"
        isLoading={archiving}
        onClose={() => !archiving && setListToArchive(null)}
        onConfirm={async () => {
          if (!listToArchive) return
          setArchiving(true)
          try {
            const count = await archiveColumnTasks(workspaceUuid, uuid, listToArchive.uuid)
            await refreshLists()
            notifySuccess(`${count} task${count === 1 ? '' : 's'} archived.`)
            setListToArchive(null)
          } catch {
            notifyError('Could not archive the tasks.')
          } finally {
            setArchiving(false)
          }
        }}
      />

      <ArchivedTasksDialog
        open={archivedOpen}
        workspaceUuid={workspaceUuid}
        boardUuid={uuid}
        onClose={() => setArchivedOpen(false)}
        onOpenTask={(reference) => {
          setArchivedOpen(false)
          openTask(reference)
        }}
        onRestored={() => void refreshLists()}
      />

      <CompletedTasksDialog
        list={boardLists.find((list) => list.uuid === completedListUuid) ?? null}
        workspaceUuid={workspaceUuid}
        boardUuid={uuid}
        refreshKey={listsVersion}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        onClose={() => setCompletedListUuid(null)}
        onOpenTask={openTask}
      />

      <TaskDialog reference={openTaskReference} onClose={() => openTask(null)} onChanged={() => void refreshLists()} />

      <BoardSettingsDialog
        open={settingsOpen}
        board={board}
        boardLists={boardLists}
        cover={cover}
        canEditBoardDetails={canEditBoardDetails}
        isSaving={savingSettings}
        isDeletingBoard={deletingBoard}
        onClose={() => !savingSettings && setSettingsOpen(false)}
        onSubmit={async (values) => {
          setSavingSettings(true)
          try {
            setBoard(await updateBoard(workspaceUuid, uuid, values))
            setSettingsOpen(false)
            notifySuccess('Board updated.')
          } catch {
            notifyError('Failed to update the board.')
          } finally {
            setSavingSettings(false)
          }
        }}
        onCreateList={async (name) => {
          await createBoardList(workspaceUuid, uuid, { name })
          await refreshLists()
        }}
        onRenameList={async (listUuid, name) => {
          await updateBoardList(workspaceUuid, uuid, listUuid, { name })
        }}
        onDeleteList={async (listUuid) => {
          await deleteBoardList(workspaceUuid, uuid, listUuid)
          await refreshLists()
        }}
        onReorderLists={async (listUuids) => {
          await reorderBoardLists(workspaceUuid, uuid, listUuids)
          await refreshLists()
        }}
        onArchiveBoard={async () => {
          try {
            await setBoardArchived(workspaceUuid, uuid, !board.archived_at)
            notifySuccess(board.archived_at ? 'Board restored.' : 'Board archived.')
            forgetLastBoard(uuid)
            navigate('/boards')
          } catch {
            notifyError('Could not change the board.')
          }
        }}
        onDeleteBoard={async () => {
          setDeletingBoard(true)
          try {
            await deleteBoard(workspaceUuid, uuid)
            notifySuccess('Board deleted.')
            navigate('/boards')
          } catch {
            notifyError('Failed to delete the board.')
          } finally {
            setDeletingBoard(false)
          }
        }}
      />
    </Stack>
  )
}
