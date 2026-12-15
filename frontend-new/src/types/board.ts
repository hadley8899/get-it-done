export type Board = {
  uuid: string
  name: string
  description: string
  color?: string | null
  icon?: string | null
  image?: string | null
  has_cover?: boolean
  tasks_count?: number
  created_at?: string
  updated_at?: string
}

export type TaskPerson = {
  uuid: string
  name: string
  email: string
  avatar?: string | null
}

export type BoardTask = {
  uuid: string
  reference: string
  name: string
  description: string
  position: number
  created_at: string
  updated_at: string
  hours_worked?: number | null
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

