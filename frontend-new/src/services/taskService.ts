import { api } from '@/api/api'
import type { Label, MyWorkTask, TaskActivity, TaskLinkType } from '@/types/task'

type Page<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number } }

export type TaskSearchFilters = {
  q?: string
  workspace?: string
  label?: string
  assignee?: 'me' | ''
  due?: 'overdue' | ''
  state?: 'open' | 'done' | ''
  archived?: boolean
  page?: number
}

export type AppNotification = {
  id: string
  kind: 'assigned' | 'comment'
  reference: string
  task_name: string
  actor: string
  excerpt: string | null
  read_at: string | null
  created_at: string
}

/** Drops empty filters so they are not sent as blank strings. */
const compact = (values: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== '' && value !== undefined && value !== false))

export const searchTasks = async (filters: TaskSearchFilters) => {
  const { data } = await api.get<Page<MyWorkTask>>('search', {
    params: compact({ ...filters, archived: filters.archived ? 1 : undefined }),
  })
  return data
}

export const fetchCalendarTasks = async (from: string, to: string, mine: boolean) => {
  const { data } = await api.get<MyWorkTask[]>('calendar', { params: { from, to, mine: mine ? 1 : 0 } })
  return data
}

export const fetchLabels = async (workspaceUuid: string) => {
  const { data } = await api.get<Label[]>(`workspaces/${workspaceUuid}/labels`)
  return data
}

export const createLabel = async (workspaceUuid: string, payload: { name: string; color: string }) => {
  const { data } = await api.post<Label>(`workspaces/${workspaceUuid}/labels`, payload)
  return data
}

export const deleteLabel = async (workspaceUuid: string, labelUuid: string) => {
  await api.delete(`workspaces/${workspaceUuid}/labels/${labelUuid}`)
}

export const setTaskLabels = async (taskUuid: string, labels: string[]) => {
  await api.put(`tasks/${taskUuid}/labels`, { labels })
}

export const addChecklistItem = async (taskUuid: string, text: string) => {
  await api.post(`tasks/${taskUuid}/checklist`, { text })
}

export const updateChecklistItem = async (taskUuid: string, itemUuid: string, payload: { text?: string; is_done?: boolean }) => {
  await api.put(`tasks/${taskUuid}/checklist/${itemUuid}`, payload)
}

export const removeChecklistItem = async (taskUuid: string, itemUuid: string) => {
  await api.delete(`tasks/${taskUuid}/checklist/${itemUuid}`)
}

export const addTaskLink = async (taskUuid: string, reference: string, type: TaskLinkType) => {
  await api.post(`tasks/${taskUuid}/links`, { reference, type })
}

export const removeTaskLink = async (taskUuid: string, linkUuid: string) => {
  await api.delete(`tasks/${taskUuid}/links/${linkUuid}`)
}

export const fetchTaskActivity = async (taskUuid: string) => {
  const { data } = await api.get<TaskActivity[]>(`tasks/${taskUuid}/activity`)
  return data
}

export const setTaskArchived = async (taskUuid: string, archived: boolean) => {
  await api.post(`tasks/${taskUuid}/archive`, { archived })
}

export const bulkArchiveTasks = async (tasks: string[], archived: boolean) => {
  await api.post('task-archive', { tasks, archived })
}

export const archiveColumnTasks = async (workspaceUuid: string, boardUuid: string, listUuid: string) => {
  const { data } = await api.post<{ archived: number }>(`boards/${workspaceUuid}/${boardUuid}/boardLists/${listUuid}/archive-tasks`)
  return data.archived
}

export const fetchArchivedTasks = async (workspaceUuid: string, boardUuid: string, page: number) => {
  const { data } = await api.get<Page<MyWorkTask>>(`boards/${workspaceUuid}/${boardUuid}/archived-tasks`, { params: { page } })
  return data
}

export const setBoardArchived = async (workspaceUuid: string, boardUuid: string, archived: boolean) => {
  await api.post(`boards/${workspaceUuid}/${boardUuid}/archive`, { archived })
}

export const fetchNotifications = async () => {
  const { data } = await api.get<{ unread_count: number; data: AppNotification[] }>('notifications', {
    headers: { 'X-Skip-Error-Toast': '1' },
  })
  return data
}

export const markNotificationsRead = async (id?: string) => {
  await api.post(id ? `notifications/read/${id}` : 'notifications/read')
}
