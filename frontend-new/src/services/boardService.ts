import { api } from '@/api/api'
import type { Board, BoardList, BoardTask, BoardTemplate, BoardTemplateItem } from '@/types/board'
import type { TaskDetails, TaskPriority } from '@/types/task'

export const fetchBoards = async (workspaceUuid: string, archived = false) => {
  const { data } = await api.get<{ data: Board[] }>(`boards/${workspaceUuid}`, { params: archived ? { archived: 1 } : undefined })
  return data.data
}

export const fetchBoardCover = async (workspaceUuid: string, boardUuid: string, signal: AbortSignal) => {
  const { data } = await api.get<Blob>(`boards/${workspaceUuid}/${boardUuid}/cover`, {
    responseType: 'blob',
    signal,
    headers: { 'X-Skip-Error-Toast': '1' },
  })
  return data
}

export const createBoard = async (
  workspaceUuid: string,
  payload: { name: string; description: string; boardTemplateUuid?: string; image?: File | null },
) => {
  const formData = new FormData()
  formData.append('name', payload.name)
  formData.append('description', payload.description)

  if (payload.boardTemplateUuid) {
    formData.append('board_template_uuid', payload.boardTemplateUuid)
  }

  if (payload.image) {
    formData.append('image', payload.image)
  }

  const { data } = await api.post<Board>(`boards/${workspaceUuid}`, formData)
  return data
}

export const fetchBoard = async (workspaceUuid: string, boardUuid: string) => {
  const { data } = await api.get<Board>(`boards/${workspaceUuid}/${boardUuid}`, {
    headers: {
      'X-Skip-Error-Toast': '1',
    },
  })
  return data
}

export const updateBoard = async (
  workspaceUuid: string,
  boardUuid: string,
  payload: {
    name: string
    description: string
    color?: string | null
    icon?: string
    image?: File | null
    removeImage?: boolean
  },
) => {
  const formData = new FormData()
  formData.append('_method', 'PUT')
  formData.append('name', payload.name)
  formData.append('description', payload.description ?? '')

  if (payload.color !== undefined) {
    formData.append('color', payload.color ?? '')
  }

  if (payload.removeImage) {
    formData.append('remove_image', '1')
  }

  if (payload.icon) {
    formData.append('icon', payload.icon)
  }

  if (payload.image) {
    formData.append('image', payload.image)
  }

  const { data } = await api.post<Board>(`boards/${workspaceUuid}/${boardUuid}`, formData)
  return data
}

export const deleteBoard = async (workspaceUuid: string, boardUuid: string) => {
  await api.delete(`boards/${workspaceUuid}/${boardUuid}`)
}

export const fetchBoardTemplates = async () => {
  const { data } = await api.get<{ data: BoardTemplate[] }>('board-templates')
  return data.data
}

export const createBoardTemplate = async (payload: { name: string; description: string }) => {
  await api.post('board-templates', payload)
}

export const fetchBoardTemplate = async (boardTemplateUuid: string) => {
  const { data } = await api.get<{ data: BoardTemplate }>(`board-templates/${boardTemplateUuid}`)
  return data.data
}

export const updateBoardTemplate = async (
  boardTemplateUuid: string,
  payload: { name: string; description: string },
) => {
  const { data } = await api.put<{ success: boolean; data: BoardTemplate }>(`board-templates/${boardTemplateUuid}`, payload)
  return data.data
}

export const deleteBoardTemplate = async (boardTemplateUuid: string) => {
  await api.delete(`board-templates/${boardTemplateUuid}`)
}

export const fetchBoardTemplateItems = async (boardTemplateUuid: string) => {
  const { data } = await api.get<{ data: BoardTemplateItem[] }>(`board-templates/items/${boardTemplateUuid}`)
  return data.data
}

export const createBoardTemplateItem = async (
  boardTemplateUuid: string,
  payload: { name: string; description: string },
) => {
  await api.post(`board-templates/items/${boardTemplateUuid}`, payload)
}

export const updateBoardTemplateItem = async (
  boardTemplateUuid: string,
  boardTemplateItemUuid: string,
  payload: { name: string; description: string },
) => {
  const { data } = await api.put<{ success: boolean; data: BoardTemplateItem }>(
    `board-templates/items/${boardTemplateUuid}/${boardTemplateItemUuid}`,
    payload,
  )
  return data.data
}

export const deleteBoardTemplateItem = async (boardTemplateUuid: string, boardTemplateItemUuid: string) => {
  await api.delete(`board-templates/items/${boardTemplateUuid}/${boardTemplateItemUuid}`)
}

export const reorderBoardTemplateItems = async (boardTemplateUuid: string, boardTemplateItemUuids: string[]) => {
  await api.post(`board-templates/items/${boardTemplateUuid}/reorder`, {
    items: {
      boardTemplateItems: boardTemplateItemUuids,
    },
  })
}

export const fetchBoardListsWithTasks = async (workspaceUuid: string, boardUuid: string) => {
  const { data } = await api.get<BoardList[]>(`boards/${workspaceUuid}/${boardUuid}/boardLists`)
  return data
}

export type CompletedTasksPage = {
  data: BoardTask[]
  meta: { current_page: number; last_page: number; total: number }
}

/** Every task in a column, newest arrivals first, including the ones the board hides. */
export const fetchCompletedTasks = async (
  workspaceUuid: string,
  boardUuid: string,
  listUuid: string,
  { search, page, priority }: { search: string; page: number; priority?: TaskPriority | '' },
) => {
  const { data } = await api.get<CompletedTasksPage>(`boards/${workspaceUuid}/${boardUuid}/boardLists/${listUuid}/completed-tasks`, {
    params: { search: search || undefined, page, priority: priority || undefined },
  })
  return data
}

export const fetchBoardListsNoTasks = async (workspaceUuid: string, boardUuid: string) => {
  const { data } = await api.get<BoardList[]>(`boards/${workspaceUuid}/${boardUuid}/boardListsNoTasks`)
  return data
}

export const createBoardList = async (workspaceUuid: string, boardUuid: string, payload: { name: string }) => {
  const { data } = await api.post<BoardList>(`boards/${workspaceUuid}/${boardUuid}/boardLists`, payload)
  return data
}

export const updateBoardList = async (
  workspaceUuid: string,
  boardUuid: string,
  boardListUuid: string,
  payload: { name: string },
) => {
  const { data } = await api.put<BoardList>(`boards/${workspaceUuid}/${boardUuid}/boardLists/${boardListUuid}`, payload)
  return data
}

export const deleteBoardList = async (workspaceUuid: string, boardUuid: string, boardListUuid: string) => {
  const { data } = await api.delete<{ success: boolean }>(
    `boards/${workspaceUuid}/${boardUuid}/boardLists/${boardListUuid}`,
  )
  return data
}

export const createTask = async (
  workspaceUuid: string,
  boardUuid: string,
  boardListUuid: string,
  payload: {
    name: string
    description: string
    points: number | null
    priority: TaskPriority
    assigned_to: string
    due_date?: string | null
  },
) => {
  const { data } = await api.post(`boards/${workspaceUuid}/${boardUuid}/${boardListUuid}/tasks`, payload)
  return data
}

export const fetchTaskDetails = async (taskUuid: string) => {
  const { data } = await api.get<TaskDetails>(`tasks/${encodeURIComponent(taskUuid)}`)
  return data
}

export const updateTask = async (
  taskUuid: string,
  payload: {
    name: string
    description: string
    points: number | null
    priority?: TaskPriority
    assigned_to: string
    board_list: string
    due_date?: string | null
    recurrence?: string | null
  },
) => {
  const { data } = await api.put(`tasks/${taskUuid}`, payload)
  return data
}

export const deleteTask = async (taskUuid: string) => {
  await api.delete(`tasks/${taskUuid}`)
}

export const addTaskComment = async (taskUuid: string, comment: string) => {
  const { data } = await api.post(`tasks/${taskUuid}/comments`, { comment })
  return data
}

export const updateTaskComment = async (taskUuid: string, commentUuid: string, comment: string) => {
  const { data } = await api.put(`tasks/${taskUuid}/comments/${commentUuid}`, { comment })
  return data
}

export const deleteTaskComment = async (taskUuid: string, commentUuid: string) => {
  await api.delete(`tasks/${taskUuid}/comments/${commentUuid}`)
}

export const uploadTaskAttachment = async (taskUuid: string, file: File) => {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post(`tasks/${taskUuid}/attachments`, formData)
  return data
}

export const downloadTaskAttachmentContent = async (taskUuid: string, attachmentUuid: string) => {
  const { data } = await api.get<Blob>(`tasks/${taskUuid}/attachments/${attachmentUuid}/content`, {
    responseType: 'blob',
    headers: {
      'X-Skip-Error-Toast': '1',
    },
  })
  return data
}

export const deleteTaskAttachment = async (taskUuid: string, attachmentUuid: string) => {
  await api.delete(`tasks/${taskUuid}/attachments/${attachmentUuid}`)
}

// Drag-and-drop operations
export const reorderBoardLists = async (
  workspaceUuid: string,
  boardUuid: string,
  boardListUuids: string[],
) => {
  await api.post(`boards/${workspaceUuid}/${boardUuid}/boardLists/reorder`, {
    boardLists: boardListUuids,
  })
}

export const moveTask = async (
  workspaceUuid: string,
  boardUuid: string,
  payload: {
    fromListUuId: string
    toListUuId: string
    fromListUuIds: string[]
    toListUuIds: string[]
  },
) => {
  await api.post(`boards/${workspaceUuid}/${boardUuid}/boardLists/move-task`, payload)
}

export const reorderTasksInList = async (
  workspaceUuid: string,
  boardUuid: string,
  boardListUuid: string,
  taskUuids: string[],
) => {
  await api.post(`boards/${workspaceUuid}/${boardUuid}/boardLists/${boardListUuid}/reorder-tasks`, {
    uuids: taskUuids,
  })
}
