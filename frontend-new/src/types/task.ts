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
  hours_worked: number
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
  hours_worked: number | null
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
