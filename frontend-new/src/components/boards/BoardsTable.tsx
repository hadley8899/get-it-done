import {
  Box,
  InputAdornment,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material'
import { SearchRounded, ViewKanbanOutlined } from '@mui/icons-material'
import { useMemo, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { boardBackgroundCss } from '@/components/boards/boardBackgrounds'
import { useBoardCover } from '@/hooks/useBoardCover'
import type { Board } from '@/types/board'

type SortKey = 'name' | 'tasks' | 'updated'

function BoardThumbnail({ board, workspaceUuid }: { board: Board; workspaceUuid: string }) {
  const coverUrl = useBoardCover(workspaceUuid, board.uuid, board.has_cover)
  const background = boardBackgroundCss(board, coverUrl)

  return (
    <Box
      aria-hidden
      sx={{
        width: 40,
        height: 28,
        flexShrink: 0,
        borderRadius: '6px',
        display: 'grid',
        placeItems: 'center',
        background: background ?? undefined,
        bgcolor: background ? undefined : 'action.selected',
        color: 'text.secondary',
      }}
    >
      {background ? null : <ViewKanbanOutlined sx={{ fontSize: 18 }} />}
    </Box>
  )
}

function formatDate(value?: string) {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function BoardsTable({ boards, workspaceUuid }: { boards: Board[]; workspaceUuid: string }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const visibleBoards = useMemo(() => {
    const term = search.trim().toLowerCase()
    const filtered = term
      ? boards.filter((board) => `${board.name} ${board.description ?? ''}`.toLowerCase().includes(term))
      : boards

    const value = (board: Board): string | number => {
      if (sortKey === 'tasks') return board.tasks_count ?? 0
      if (sortKey === 'updated') return board.updated_at ? new Date(board.updated_at).getTime() : 0
      return board.name.toLowerCase()
    }

    return [...filtered].sort((first, second) => {
      const a = value(first)
      const b = value(second)
      const result = a < b ? -1 : a > b ? 1 : 0
      return sortDirection === 'asc' ? result : -result
    })
  }, [boards, search, sortDirection, sortKey])

  const sortBy = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection(key === 'name' ? 'asc' : 'desc')
    }
  }

  const header = (key: SortKey, label: string, align: 'left' | 'right' = 'left') => (
    <TableCell align={align} sortDirection={sortKey === key ? sortDirection : false}>
      <TableSortLabel active={sortKey === key} direction={sortKey === key ? sortDirection : 'asc'} onClick={() => sortBy(key)}>
        {label}
      </TableSortLabel>
    </TableCell>
  )

  return (
    <Box>
      <TextField
        size="small"
        placeholder="Search boards"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        sx={{ mb: 2, width: { xs: '100%', sm: 320 } }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
      />
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '12px' }}>
        <Table size="small" aria-label="Boards">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', py: 1.25 } }}>
              {header('name', 'Name')}
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Description</TableCell>
              {header('tasks', 'Tasks', 'right')}
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }} sortDirection={sortKey === 'updated' ? sortDirection : false}>
                <TableSortLabel
                  active={sortKey === 'updated'}
                  direction={sortKey === 'updated' ? sortDirection : 'asc'}
                  onClick={() => sortBy('updated')}
                >
                  Last updated
                </TableSortLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleBoards.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                    No boards match “{search}”.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              visibleBoards.map((board) => (
                <TableRow
                  key={board.uuid}
                  hover
                  onClick={() => navigate(`/boards/${board.uuid}`)}
                  sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
                >
                  <TableCell sx={{ py: 1.25 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <BoardThumbnail board={board} workspaceUuid={workspaceUuid} />
                      <Link
                        component={RouterLink}
                        to={`/boards/${board.uuid}`}
                        underline="hover"
                        color="text.primary"
                        sx={{ fontWeight: 600 }}
                        onClick={(event) => event.stopPropagation()}
                      >
                        {board.name}
                      </Link>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, color: 'text.secondary', maxWidth: 420 }}>
                    <Typography variant="body2" noWrap color="text.secondary">
                      {board.description || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {board.tasks_count ?? '—'}
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                    {formatDate(board.updated_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}
