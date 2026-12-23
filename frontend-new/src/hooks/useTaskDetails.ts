import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addTaskComment,
  deleteTask,
  deleteTaskAttachment,
  deleteTaskComment,
  fetchBoardListsNoTasks,
  fetchTaskDetails,
  updateTask,
  updateTaskComment,
  uploadTaskAttachment,
} from '@/services/boardService'
import { notifyError, notifySuccess } from '@/services/toastService'
import {
  addChecklistItem,
  addTaskLink,
  removeChecklistItem,
  removeTaskLink,
  setTaskArchived,
  setTaskLabels,
  updateChecklistItem,
} from '@/services/taskService'
import { fetchWorkspaceMembers } from '@/services/workspaceService'
import type { BoardList } from '@/types/board'
import type { ChecklistItem, Label, TaskDetails, TaskLink, TaskLinkType, TaskPriority, TaskRecurrence } from '@/types/task'
import type { WorkspaceMember } from '@/types/workspace'

export type TaskFieldPatch = Partial<{
  name: string
  description: string
  points: number | null
  priority: TaskPriority
  assigned_to: string | null
  board_list: string
  due_date: string | null
  recurrence: TaskRecurrence | null
}>

/**
 * Loads a task with everything its editor needs (statuses and people) and saves
 * single-field edits straight away, Jira style. `onChanged` lets a board refresh its cards.
 * Mount it with `key={reference}` so switching tasks starts from a clean state.
 */
export function useTaskDetails(reference: string, onChanged?: () => void) {
  const [task, setTask] = useState<TaskDetails | null>(null)
  const [lists, setLists] = useState<BoardList[]>([])
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [savingField, setSavingField] = useState<keyof TaskFieldPatch | null>(null)
  const onChangedRef = useRef(onChanged)

  useEffect(() => {
    onChangedRef.current = onChanged
  }, [onChanged])

  const reload = useCallback(async (key: string) => {
    const details = await fetchTaskDetails(key)
    setTask(details)
    return details
  }, [])

  useEffect(() => {
    let current = true

    void (async () => {
      try {
        const details = await fetchTaskDetails(reference)
        if (!current) return
        setTask(details)
        const [boardLists, workspaceMembers] = await Promise.all([
          fetchBoardListsNoTasks(details.workspace_uuid, details.board.uuid).catch(() => [] as BoardList[]),
          fetchWorkspaceMembers(details.workspace_uuid).catch(() => [] as WorkspaceMember[]),
        ])
        if (!current) return
        setLists(boardLists)
        setMembers(workspaceMembers)
      } catch {
        if (current) setNotFound(true)
      } finally {
        if (current) setLoading(false)
      }
    })()

    return () => {
      current = false
    }
  }, [reference])

  const saveField = useCallback(async (patch: TaskFieldPatch) => {
    if (!task) return
    const field = Object.keys(patch)[0] as keyof TaskFieldPatch
    const previous = task
    const assignee = patch.assigned_to === undefined
      ? task.assigned_to
      : members.find((member) => member.user.uuid === patch.assigned_to)?.user ?? null
    const nextList = lists.find((list) => list.uuid === (patch.board_list ?? task.board_list))

    const optimistic: TaskDetails = {
      ...task,
      ...('name' in patch ? { name: patch.name! } : {}),
      ...('description' in patch ? { description: patch.description ?? '' } : {}),
      ...('points' in patch ? { points: patch.points ?? null } : {}),
      ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
      ...('due_date' in patch ? { due_date: patch.due_date ?? null } : {}),
      ...('recurrence' in patch ? { recurrence: patch.recurrence ?? null } : {}),
      assigned_to: assignee,
      board_list: nextList?.uuid ?? task.board_list,
      list_name: nextList?.name ?? task.list_name,
    }

    setTask(optimistic)
    setSavingField(field)
    try {
      await updateTask(task.uuid, {
        name: optimistic.name,
        description: optimistic.description ?? '',
        points: optimistic.points ?? null,
        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
        assigned_to: optimistic.assigned_to?.uuid ?? '',
        board_list: optimistic.board_list,
        ...('due_date' in patch ? { due_date: patch.due_date ?? null } : {}),
        ...('recurrence' in patch ? { recurrence: patch.recurrence ?? null } : {}),
      })
      // Picks up what the server changed as a result, such as a repeat moving to the next task.
      await reload(task.uuid).catch(() => undefined)
      onChangedRef.current?.()
    } catch {
      setTask(previous)
    } finally {
      setSavingField(null)
    }
  }, [lists, members, reload, task])

  const refreshAfter = useCallback(async (action: () => Promise<unknown>, success?: string) => {
    if (!task) return
    await action()
    await reload(task.uuid)
    onChangedRef.current?.()
    if (success) notifySuccess(success)
  }, [reload, task])

  const addComment = useCallback((comment: string) => refreshAfter(() => addTaskComment(task!.uuid, comment)), [refreshAfter, task])
  const editComment = useCallback((uuid: string, comment: string) => refreshAfter(() => updateTaskComment(task!.uuid, uuid, comment)), [refreshAfter, task])
  const removeComment = useCallback((uuid: string) => refreshAfter(() => deleteTaskComment(task!.uuid, uuid), 'Comment deleted.'), [refreshAfter, task])
  const removeAttachment = useCallback((uuid: string) => refreshAfter(() => deleteTaskAttachment(task!.uuid, uuid), 'Attachment deleted.'), [refreshAfter, task])

  const uploadAttachments = useCallback(async (files: File[]) => {
    if (!task || files.length === 0) return
    let uploaded = 0
    for (const file of files) {
      try {
        await uploadTaskAttachment(task.uuid, file)
        uploaded += 1
      } catch {
        notifyError(`Could not upload ${file.name}.`)
      }
    }
    if (uploaded > 0) {
      await reload(task.uuid)
      onChangedRef.current?.()
      notifySuccess(uploaded === 1 ? 'Attachment uploaded.' : `${uploaded} attachments uploaded.`)
    }
  }, [reload, task])

  const setLabels = useCallback(
    (labels: Label[]) => refreshAfter(() => setTaskLabels(task!.uuid, labels.map((label) => label.uuid))),
    [refreshAfter, task],
  )
  const addItem = useCallback((text: string) => refreshAfter(() => addChecklistItem(task!.uuid, text)), [refreshAfter, task])
  const toggleItem = useCallback(
    (item: ChecklistItem) => refreshAfter(() => updateChecklistItem(task!.uuid, item.uuid, { is_done: !item.is_done })),
    [refreshAfter, task],
  )
  const removeItem = useCallback((item: ChecklistItem) => refreshAfter(() => removeChecklistItem(task!.uuid, item.uuid)), [refreshAfter, task])
  const addLink = useCallback(
    (reference: string, type: TaskLinkType) => refreshAfter(() => addTaskLink(task!.uuid, reference, type)),
    [refreshAfter, task],
  )
  const removeLink = useCallback((link: TaskLink) => refreshAfter(() => removeTaskLink(task!.uuid, link.uuid)), [refreshAfter, task])
  const setArchived = useCallback(
    (archived: boolean) => refreshAfter(() => setTaskArchived(task!.uuid, archived), archived ? 'Task archived.' : 'Task restored.'),
    [refreshAfter, task],
  )

  const remove = useCallback(async () => {
    if (!task) return
    await deleteTask(task.uuid)
    onChangedRef.current?.()
    notifySuccess(`${task.reference} deleted.`)
  }, [task])

  return {
    task,
    lists,
    members,
    loading,
    notFound,
    savingField,
    saveField,
    addComment,
    editComment,
    removeComment,
    uploadAttachments,
    removeAttachment,
    remove,
    setLabels,
    addItem,
    toggleItem,
    removeItem,
    addLink,
    removeLink,
    setArchived,
  }
}

export type TaskDetailsState = ReturnType<typeof useTaskDetails>
