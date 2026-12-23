import { Box, Button, Checkbox, FormControlLabel, InputAdornment, MenuItem, Pagination, Paper, Stack, TextField, Typography } from '@mui/material'
import { SearchRounded } from '@mui/icons-material'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TaskRow } from '@/components/dashboard/TaskRow'
import { PageHeader } from '@/components/PageHeader'
import { bulkArchiveTasks, searchTasks } from '@/services/taskService'
import { notifySuccess } from '@/services/toastService'
import { fetchWorkspaces } from '@/services/workspaceService'
import type { MyWorkTask } from '@/types/task'
import type { Workspace } from '@/types/workspace'

/** Filters live in the address bar, so a search can be bookmarked and Back works. */
export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [tasks, setTasks] = useState<MyWorkTask[] | null>(null)
  const [meta, setMeta] = useState({ last_page: 1, total: 0 })
  const [selected, setSelected] = useState<string[]>([])
  const [draft, setDraft] = useState(params.get('q') ?? '')

  const q = params.get('q') ?? ''
  const workspace = params.get('workspace') ?? ''
  const state = (params.get('state') ?? '') as 'open' | 'done' | ''
  const assignee = (params.get('assignee') ?? '') as 'me' | ''
  const due = (params.get('due') ?? '') as 'overdue' | ''
  const archived = params.get('archived') === '1'
  const page = Number(params.get('page') ?? 1)

  const set = useCallback(
    (key: string, value: string) =>
      setParams(
        (next) => {
          if (value) next.set(key, value)
          else next.delete(key)
          if (key !== 'page') next.delete('page')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  useEffect(() => {
    void fetchWorkspaces().then(setWorkspaces).catch(() => undefined)
  }, [])

  useEffect(() => {
    if (draft === q) return
    const timer = window.setTimeout(() => set('q', draft), 300)
    return () => window.clearTimeout(timer)
  }, [draft, q, set])

  const load = useCallback(
    (isCurrent: () => boolean = () => true) =>
      searchTasks({ q, workspace, state, assignee, due, archived, page })
        .then((result) => {
          if (!isCurrent()) return
          setTasks(result.data)
          setMeta(result.meta)
          setSelected([])
        })
        .catch(() => isCurrent() && setTasks([])),
    [archived, assignee, due, page, q, state, workspace],
  )

  useEffect(() => {
    let current = true
    void load(() => current)
    return () => {
      current = false
    }
  }, [load])

  const archive = async (value: boolean) => {
    try {
      await bulkArchiveTasks(selected, value)
      notifySuccess(`${selected.length} task${selected.length === 1 ? '' : 's'} ${value ? 'archived' : 'restored'}.`)
      await load()
    } catch {
      // The API client shows the error.
    }
  }

  const chosen = (tasks ?? []).filter((task) => selected.includes(task.uuid))
  const select = (label: string, key: string, value: string, options: [string, string][]) => (
    <TextField select size="small" label={label} value={value} onChange={(event) => set(key, event.target.value)} sx={{ minWidth: 150 }} slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
      {options.map(([option, text]) => <MenuItem key={option} value={option}>{text}</MenuItem>)}
    </TextField>
  )

  return (
    <Stack spacing={2} sx={{ maxWidth: 1100, mx: 'auto' }}>
      <PageHeader compact title="Search" description="Every task in every workspace you belong to." />
      <TextField
        autoFocus
        placeholder="Search names, descriptions, comments, checklists or a reference like ACME-42"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> }, htmlInput: { 'aria-label': 'Search tasks', maxLength: 255 } }}
      />
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
        {select('Workspace', 'workspace', workspace, [['', 'All workspaces'], ...workspaces.map((entry): [string, string] => [entry.uuid, entry.name])])}
        {select('Status', 'state', state, [['', 'Any status'], ['open', 'Open'], ['done', 'Done']])}
        {select('Assignee', 'assignee', assignee, [['', 'Anyone'], ['me', 'Me']])}
        {select('Due', 'due', due, [['', 'Any date'], ['overdue', 'Overdue']])}
        <FormControlLabel control={<Checkbox checked={archived} onChange={(event) => set('archived', event.target.checked ? '1' : '')} />} label="Include archived" />
      </Stack>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 36 }}>
        <Checkbox
          size="small"
          checked={Boolean(tasks?.length) && selected.length === tasks?.length}
          indeterminate={selected.length > 0 && selected.length < (tasks?.length ?? 0)}
          onChange={(event) => setSelected(event.target.checked ? (tasks ?? []).map((task) => task.uuid) : [])}
          slotProps={{ input: { 'aria-label': 'Select all on this page' } }}
        />
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {selected.length ? `${selected.length} selected` : `${meta.total} task${meta.total === 1 ? '' : 's'}`}
        </Typography>
        {chosen.some((task) => !task.archived_at) ? <Button size="small" variant="outlined" onClick={() => void archive(true)}>Archive</Button> : null}
        {chosen.some((task) => task.archived_at) ? <Button size="small" variant="outlined" onClick={() => void archive(false)}>Restore</Button> : null}
      </Stack>

      <Paper variant="outlined" sx={{ borderRadius: '12px', boxShadow: 'none', p: 1 }}>
        {tasks === null ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>Searching…</Typography>
        ) : tasks.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>No tasks match.</Typography>
        ) : (
          tasks.map((task) => (
            <Stack key={task.uuid} direction="row" sx={{ alignItems: 'center', opacity: task.archived_at ? 0.6 : 1 }}>
              <Checkbox
                size="small"
                checked={selected.includes(task.uuid)}
                onChange={() => setSelected((current) => (current.includes(task.uuid) ? current.filter((uuid) => uuid !== task.uuid) : [...current, task.uuid]))}
                slotProps={{ input: { 'aria-label': `Select ${task.reference}` } }}
              />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <TaskRow task={task} showStatus showAssignee />
              </Box>
            </Stack>
          ))
        )}
      </Paper>
      {meta.last_page > 1 ? <Pagination count={meta.last_page} page={page} onChange={(_, value) => set('page', String(value))} sx={{ alignSelf: 'center' }} /> : null}
    </Stack>
  )
}
