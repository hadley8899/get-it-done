import { Paper } from '@mui/material'
import { useNavigate, useParams } from 'react-router-dom'
import { TaskView } from '@/components/tasks/TaskView'
import { useTaskDetails } from '@/hooks/useTaskDetails'
import { notifyError } from '@/services/toastService'
import { fetchWorkspace, setStoredActiveWorkspace } from '@/services/workspaceService'

export function TaskDetailsPage() {
  const { reference = '' } = useParams()
  return <TaskDetailsView key={reference} reference={reference} />
}

function TaskDetailsView({ reference }: { reference: string }) {
  const navigate = useNavigate()
  const state = useTaskDetails(reference)

  const openBoard = async () => {
    if (!state.task) return
    try {
      setStoredActiveWorkspace(await fetchWorkspace(state.task.workspace_uuid))
      navigate(`/boards/${state.task.board.uuid}`)
    } catch {
      notifyError('Could not open the task board.')
    }
  }

  return (
    <Paper variant="outlined" sx={{ maxWidth: 1200, mx: 'auto', borderRadius: '12px', boxShadow: 'none', overflow: 'hidden' }}>
      <TaskView
        state={state}
        onOpenBoard={() => void openBoard()}
        onDeleted={() => void openBoard()}
      />
    </Paper>
  )
}
