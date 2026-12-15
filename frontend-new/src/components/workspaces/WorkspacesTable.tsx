import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { DeleteOutlineRounded, MoreHorizRounded, PersonAddAlt1Outlined, SearchRounded, SettingsOutlined } from '@mui/icons-material'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserAvatar } from '@/components/UserAvatar'
import type { Workspace } from '@/types/workspace'

function formatDate(value?: string) {
  if (!value) return '—'
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function WorkspaceActions({
  workspace,
  onInvite,
  onDelete,
}: {
  workspace: Workspace
  onInvite: (workspace: Workspace) => void
  onDelete: (workspace: Workspace) => void
}) {
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)

  return (
    <>
      <Tooltip title="Workspace actions" arrow>
        <IconButton
          size="small"
          aria-label={`${workspace.name} actions`}
          onClick={(event) => {
            event.stopPropagation()
            setAnchor(event.currentTarget)
          }}
        >
          <MoreHorizRounded fontSize="small" />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close} onClick={(event) => event.stopPropagation()}>
        <MenuItem onClick={() => { close(); navigate(`/workspaces/update/${workspace.uuid}`) }}>
          <ListItemIcon><SettingsOutlined fontSize="small" /></ListItemIcon>
          Settings and members
        </MenuItem>
        <MenuItem onClick={() => { close(); onInvite(workspace) }}>
          <ListItemIcon><PersonAddAlt1Outlined fontSize="small" /></ListItemIcon>
          Invite people
        </MenuItem>
        <MenuItem onClick={() => { close(); onDelete(workspace) }} sx={{ color: 'error.main' }}>
          <ListItemIcon><DeleteOutlineRounded fontSize="small" color="error" /></ListItemIcon>
          Delete workspace
        </MenuItem>
      </Menu>
    </>
  )
}

/**
 * Workspaces as a searchable table. Clicking a row switches to that workspace and opens its boards;
 * owners get settings, invites and delete in the row menu.
 */
export function WorkspacesTable({
  workspaces,
  activeWorkspaceUuid,
  currentUserUuid,
  onOpen,
  onInvite,
  onDelete,
}: {
  workspaces: Workspace[]
  activeWorkspaceUuid: string | null
  currentUserUuid?: string
  onOpen: (workspace: Workspace) => void
  onInvite: (workspace: Workspace) => void
  onDelete: (workspace: Workspace) => void
}) {
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    const filtered = term
      ? workspaces.filter((workspace) => `${workspace.name} ${workspace.description ?? ''} ${workspace.user?.name ?? ''}`.toLowerCase().includes(term))
      : workspaces
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name))
  }, [search, workspaces])

  return (
    <Stack spacing={2}>
      {workspaces.length > 4 ? (
        <TextField
          size="small"
          placeholder="Search workspaces"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ width: { xs: '100%', sm: 320 } }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> } }}
        />
      ) : null}
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '12px' }}>
        <Table size="small" aria-label="Workspaces">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', py: 1.25, whiteSpace: 'nowrap' } }}>
              <TableCell>Name</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Owner</TableCell>
              <TableCell align="right">People</TableCell>
              <TableCell align="right">Boards</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Last updated</TableCell>
              <TableCell align="right" sx={{ width: 150 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>No workspaces match “{search}”.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              visible.map((workspace) => {
                const isActive = workspace.uuid === activeWorkspaceUuid
                const isOwner = Boolean(currentUserUuid) && workspace.user?.uuid === currentUserUuid

                return (
                  <TableRow
                    key={workspace.uuid}
                    hover
                    onClick={() => onOpen(workspace)}
                    sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
                  >
                    <TableCell sx={{ py: 1.25 }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <UserAvatar user={{ uuid: workspace.uuid, name: workspace.name }} size={32} square showTooltip={false} />
                        <Box sx={{ minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{workspace.name}</Typography>
                            {isActive ? <Chip label="Current" size="small" color="primary" sx={{ height: 20, fontSize: 11 }} /> : null}
                          </Stack>
                          {workspace.description ? (
                            <Typography variant="caption" color="text.secondary" noWrap component="div" sx={{ maxWidth: 380 }}>
                              {workspace.description}
                            </Typography>
                          ) : null}
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                      {workspace.user ? (
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <UserAvatar user={workspace.user} size={24} showTooltip={false} />
                          <Typography variant="body2" noWrap>{isOwner ? 'You' : workspace.user.name}</Typography>
                        </Stack>
                      ) : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {workspace.members_count === undefined ? '—' : workspace.members_count + 1}
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{workspace.boards_count ?? '—'}</TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                      {formatDate(workspace.updated_at)}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Button size="small" onClick={(event) => { event.stopPropagation(); onOpen(workspace) }}>
                        Open boards
                      </Button>
                      {isOwner ? (
                        <WorkspaceActions workspace={workspace} onInvite={onInvite} onDelete={onDelete} />
                      ) : (
                        <Box component="span" sx={{ display: 'inline-block', width: 34 }} />
                      )}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  )
}
