export const TASK_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const

export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const DEFAULT_TASK_PRIORITY: TaskPriority = 'normal'

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
}

export const TASK_RECURRENCES = ['daily', 'weekly', 'fortnightly', 'monthly', 'yearly'] as const

export type TaskRecurrence = (typeof TASK_RECURRENCES)[number]

export const TASK_RECURRENCE_LABELS: Record<TaskRecurrence, string> = {
  daily: 'Every day',
  weekly: 'Every week',
  fortnightly: 'Every two weeks',
  monthly: 'Every month',
  yearly: 'Every year',
}

export type Label = { uuid: string; name: string; color: string }

export const LABEL_COLORS = ['#e5484d', '#f76b15', '#d6a100', '#30a46c', '#0091ff', '#8e4ec6', '#d6409f', '#687076']

export type ChecklistItem = { uuid: string; text: string; is_done: boolean }

export type TaskLinkType = 'blocked_by' | 'blocks' | 'related'

export const TASK_LINK_LABELS: Record<TaskLinkType, string> = {
  blocked_by: 'Blocked by',
  blocks: 'Blocks',
  related: 'Related to',
}

export type TaskLink = {
  uuid: string
  type: TaskLinkType
  task: { uuid: string; reference: string; name: string; list_name: string; is_done: boolean }
}

export type TaskActivity = {
  id: number
  action: string
  details: { from?: string | null; to?: string | number | null; type?: TaskLinkType } | null
  user: string | null
  created_at: string
}

/** Fields shared by every place a task is listed. */
export type TaskExtras = {
  /** YYYY-MM-DD */
  due_date: string | null
  recurrence: TaskRecurrence | null
  archived_at: string | null
  labels: Label[]
  checklist_count?: number
  checklist_done_count?: number
  open_blockers_count?: number
}

export type TaskComment = {
  uuid: string
  comment: string
  created_at: string
  updated_at: string
  user: {
    uuid: string
    name: string
    email: string
    avatar?: string | null
  }
}

export type TaskAttachment = {
  uuid: string
  original_name: string
  mime_type?: string | null
  extension?: string | null
  size_bytes: number
  is_image: boolean
  created_at: string
  updated_at: string
}

export type TaskDetails = {
  due_date: string | null
  recurrence: TaskRecurrence | null
  archived_at: string | null
  labels: Label[]
  checklist: ChecklistItem[]
  links: TaskLink[]
  uuid: string
  reference: string
  workspace_uuid: string
  board: { uuid: string; name: string }
  list_name: string
  name: string
  description: string
  points: number | null
  priority: TaskPriority
  user: {
    uuid: string
    name: string
    email: string
    avatar?: string | null
  }
  assigned_to?: {
    uuid: string
    name: string
    email: string
    avatar?: string | null
  } | null
  position: number
  comments: TaskComment[]
  attachments: TaskAttachment[]
  board_list: string
  created_at: string
  updated_at: string
}

export type MyWorkTask = TaskExtras & {
  is_done: boolean
  uuid: string
  reference: string
  name: string
  list_name: string
  board: { uuid: string; name: string }
  workspace: { uuid: string; name: string }
  assigned_to: { uuid: string; name: string; email: string; avatar?: string | null } | null
  points: number | null
  priority: TaskPriority
  comments_count?: number
  attachments_count?: number
  updated_at: string
}

export type MyWork = {
  /** Unfinished tasks assigned to the user. */
  assigned: MyWorkTask[]
  /** The user's most recently finished tasks (a capped sample of done_count). */
  done: MyWorkTask[]
  done_count: number
  recent: MyWorkTask[]
}

/** Story-point estimates a task may carry (Fibonacci, as in sprint planning). Mirrors Task::POINT_VALUES. */
export const STORY_POINT_VALUES = [1, 2, 3, 5, 8, 13, 21] as const
