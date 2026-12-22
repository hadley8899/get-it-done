export const TASK_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const

export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const DEFAULT_TASK_PRIORITY: TaskPriority = 'normal'

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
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

export type MyWorkTask = {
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
