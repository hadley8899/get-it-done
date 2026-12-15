import { api } from '@/api/api'
import type { MyWork } from '@/types/task'

export const fetchMyWork = async () => {
  const { data } = await api.get<MyWork>('my-work')
  return data
}
