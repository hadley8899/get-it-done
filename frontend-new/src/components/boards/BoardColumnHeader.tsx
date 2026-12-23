import { IconButton, InputBase, ListItemIcon, Menu, MenuItem, Stack, Typography } from '@mui/material'
import { ArchiveOutlined, ArrowBackRounded, ArrowForwardRounded, DeleteOutlineRounded, MoreHorizRounded } from '@mui/icons-material'
import { useState } from 'react'

/**
 * Column title that renames on click (Enter or blur saves, Escape cancels), with a menu to
 * move or delete the column.
 */
export function BoardColumnHeader({
  name,
  count,
  canMoveLeft,
  canMoveRight,
  onRename,
  onMove,
  onDelete,
  onArchiveTasks,
}: {
  onArchiveTasks: () => void
  name: string
  count: string
  canMoveLeft: boolean
  canMoveRight: boolean
  onRename: (name: string) => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  const commit = () => {
    setEditing(false)
    const trimmed = draft.trim()
    if (trimmed && trimmed !== name) {
      onRename(trimmed)
    } else {
      setDraft(name)
    }
  }

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', pl: 1, pr: 0.5, pt: 1, pb: 0.5, minHeight: 44 }}>
      {editing ? (
        <InputBase
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') {
              setDraft(name)
              setEditing(false)
            }
          }}
          inputProps={{ 'aria-label': 'Column name', maxLength: 255 }}
          sx={{
            flex: 1,
            fontSize: 13,
            fontWeight: 700,
            px: 0.75,
            borderRadius: '6px',
            bgcolor: 'background.paper',
            boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}`,
          }}
        />
      ) : (
        <Typography
          component="button"
          type="button"
          onClick={() => {
            setDraft(name)
            setEditing(true)
          }}
          title="Rename column"
          variant="caption"
          noWrap
          sx={{
            border: 0,
            background: 'none',
            cursor: 'pointer',
            textAlign: 'left',
            px: 0.75,
            py: 0.25,
            borderRadius: '6px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'text.secondary',
            minWidth: 0,
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          {name}
        </Typography>
      )}
      {editing ? null : (
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, flex: 1 }}>
          {count}
        </Typography>
      )}
      <IconButton size="small" aria-label={`${name} column actions`} onClick={(event) => setMenuAnchor(event.currentTarget)}>
        <MoreHorizRounded fontSize="small" />
      </IconButton>
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem disabled={!canMoveLeft} onClick={() => { setMenuAnchor(null); onMove(-1) }}>
          <ListItemIcon><ArrowBackRounded fontSize="small" /></ListItemIcon>
          Move left
        </MenuItem>
        <MenuItem disabled={!canMoveRight} onClick={() => { setMenuAnchor(null); onMove(1) }}>
          <ListItemIcon><ArrowForwardRounded fontSize="small" /></ListItemIcon>
          Move right
        </MenuItem>
        <MenuItem onClick={() => { setMenuAnchor(null); onArchiveTasks() }}>
          <ListItemIcon><ArchiveOutlined fontSize="small" /></ListItemIcon>
          Archive all tasks
        </MenuItem>
        <MenuItem onClick={() => { setMenuAnchor(null); onDelete() }} sx={{ color: 'error.main' }}>
          <ListItemIcon><DeleteOutlineRounded fontSize="small" color="error" /></ListItemIcon>
          Delete column
        </MenuItem>
      </Menu>
    </Stack>
  )
}
