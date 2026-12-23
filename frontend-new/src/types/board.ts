import type { TaskExtras, TaskPriority } from '@/types/task'

export type Board = {
  uuid: string
  name: string
  description: string
  color?: string | null
  icon?: string | null
  image?: string | null
  has_cover?: boolean
  tasks_count?: number
  archived_at?: string | null
  created_at?: string
  updated_at?: string
}

export type TaskPerson = {
  uuid: string
  name: string
  email: string
  avatar?: string | null
}

export type BoardTask = TaskExtras & {
  uuid: string
  reference: string
  name: string
  description: string
  position: number
  created_at: string
  updated_at: string
  /** When the task arrived in its current column. */
  list_entered_at?: string | null
  points?: number | null
  priority: TaskPriority
  comments_count?: number
  attachments_count?: number
  user?: TaskPerson | null
  assigned_to?: TaskPerson | null
}

export type BoardList = {
  uuid: string
  name: string
  position: number
  created_at?: string
  updated_at?: string
  tasks: BoardTask[]
  /** The column's name contains one of the user's done words. */
  is_done?: boolean
  /** Finished tasks left off `tasks` because they arrived before the hide-after cutoff. */
  hidden_tasks_count?: number
}

export type BoardTemplate = {
  uuid: string
  name: string
  items: string
  description: string
  created_at: string
  updated_at: string
}

export type BoardTemplateItem = {
  uuid: string
  board_template_uuid: string
  name: string
  description: string
  order: number
  created_at: string
  updated_at: string
}

