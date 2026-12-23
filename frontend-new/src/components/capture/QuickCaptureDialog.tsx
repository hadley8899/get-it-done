import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { createTask, fetchBoardListsNoTasks, fetchBoards } from '@/services/boardService'
import { notifyError, notifySuccess } from '@/services/toastService'
import { getStoredActiveWorkspace } from '@/services/workspaceService'
import type { Board, BoardList } from '@/types/board'
import { DEFAULT_TASK_PRIORITY, TASK_PRIORITIES, TASK_PRIORITY_LABELS, type TaskPriority } from '@/types/task'
import type { Workspace } from '@/types/workspace'

const LAST_KEY = 'quickCaptureTarget'

type Target = { workspace?: string; board?: string; list?: string }

const lastTarget = (): Target => {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) ?? '{}') as Target
  } catch {
    return {}
  }
}

function CaptureForm({ workspaces, onClose }: { workspaces: Workspace[]; onClose: () => void }) {
  const [remembered] = useState(lastTarget)
  const [workspace, setWorkspace] = useState(() => {
    const preferred = [remembered.workspace, getStoredActiveWorkspace()?.uuid]
    return preferred.find((uuid) => workspaces.some((entry) => entry.uuid === uuid)) ?? workspaces[0]?.uuid ?? ''
  })
  const [boards, setBoards] = useState<Board[]>([])
  const [board, setBoard] = useState('')
  const [lists, setLists] = useState<BoardList[]>([])
  const [list, setList] = useState('')
  const [name, setName] = useState('')
  const [due, setDue] = useState('')
  const [priority, setPriority] = useState<TaskPriority>(DEFAULT_TASK_PRIORITY)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!workspace) return
    let current = true
    void fetchBoards(workspace)
      .then((data) => {
        if (!current) return
        setBoards(data)
        setBoard(data.find((entry) => entry.uuid === remembered.board)?.uuid ?? data[0]?.uuid ?? '')
      })
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [remembered.board, workspace])

  useEffect(() => {
    if (!board) return
    let current = true
    void fetchBoardListsNoTasks(workspace, board)
      .then((data) => {
        if (!current) return
        setLists(data)
        setList(data.find((entry) => entry.uuid === remembered.list)?.uuid ?? data[0]?.uuid ?? '')
      })
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [board, remembered.list, workspace])

  const ready = Boolean(name.trim() && board && list && !saving)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!ready) return
    setSaving(true)
    try {
      const task = await createTask(workspace, board, list, {
        name: name.trim(),
        description: '',
        points: null,
        priority,
        assigned_to: 'current user',
        due_date: due || null,
      })
      localStorage.setItem(LAST_KEY, JSON.stringify({ workspace, board, list }))
      notifySuccess(`${task.reference} created.`)
      // Lets an open board or dashboard show the new task.
      window.dispatchEvent(new Event('task:captured'))
      onClose()
    } catch {
      notifyError('Could not create the task.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <DialogContent>
        <Stack spacing={2}>
          <TextField autoFocus label="What needs doing?" value={name} onChange={(event) => setName(event.target.value)} slotProps={{ htmlInput: { maxLength: 255 } }} />
          <TextField select label="Workspace" size="small" value={workspace} onChange={(event) => { setWorkspace(event.target.value); setBoards([]); setBoard(''); setLists([]); setList('') }}>
            {workspaces.map((entry) => <MenuItem key={entry.uuid} value={entry.uuid}>{entry.name}</MenuItem>)}
          </TextField>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField select fullWidth label="Board" size="small" value={board} onChange={(event) => { setBoard(event.target.value); setLists([]); setList('') }}>
              {boards.map((entry) => <MenuItem key={entry.uuid} value={entry.uuid}>{entry.name}</MenuItem>)}
            </TextField>
            <TextField select fullWidth label="Column" size="small" value={list} onChange={(event) => setList(event.target.value)}>
              {lists.map((entry) => <MenuItem key={entry.uuid} value={entry.uuid}>{entry.name}</MenuItem>)}
            </TextField>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField type="date" fullWidth label="Due date" size="small" value={due} onChange={(event) => setDue(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField select fullWidth label="Priority" size="small" value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
              {TASK_PRIORITIES.map((entry) => <MenuItem key={entry} value={entry}>{TASK_PRIORITY_LABELS[entry]}</MenuItem>)}
            </TextField>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!ready}>Create task</Button>
      </DialogActions>
    </form>
  )
}

/** Adds a task from anywhere, assigned to you. */
export function QuickCaptureDialog({ open, workspaces, onClose }: { open: boolean; workspaces: Workspace[]; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>New task</DialogTitle>
      {open ? <CaptureForm workspaces={workspaces} onClose={onClose} /> : null}
    </Dialog>
  )
}
