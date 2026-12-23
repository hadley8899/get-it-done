/** Due dates are plain calendar days (YYYY-MM-DD); compare them in the viewer's local time. */
export function toDateKey(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function isOverdue(due: string | null | undefined) {
  return Boolean(due) && due! < toDateKey(new Date())
}

export function formatDueDate(due: string) {
  const [year, month, day] = due.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const today = new Date()
  const days = Math.round((date.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000)

  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(year !== today.getFullYear() ? { year: 'numeric' } : {}),
  })
}
