import { Dialog } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { TaskView } from '@/components/tasks/TaskView'
import { useTaskDetails } from '@/hooks/useTaskDetails'

/**
 * Large issue dialog opened from the board. Edits save as you go and `onChanged`
 * refreshes the board behind it.
 */
function TaskDialogContent({ reference, onClose, onChanged }: { reference: string; onClose: () => void; onChanged: () => void }) {
  const navigate = useNavigate()
  const state = useTaskDetails(reference, onChanged)

  return (
    <TaskView
      state={state}
      onClose={onClose}
      onOpenFullPage={() => navigate(`/tasks/${state.task?.reference ?? reference}`)}
      onDeleted={onClose}
    />
  )
}

export function TaskDialog({
  reference,
  onClose,
  onChanged,
}: {
  reference: string | null
  onClose: () => void
  onChanged: () => void
}) {
  return (
    <Dialog
      open={reference !== null}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      scroll="body"
      slotProps={{ paper: { sx: { borderRadius: '12px', my: { xs: 2, md: 6 } } } }}
    >
      {reference ? <TaskDialogContent key={reference} reference={reference} onClose={onClose} onChanged={onChanged} /> : null}
    </Dialog>
  )
}
