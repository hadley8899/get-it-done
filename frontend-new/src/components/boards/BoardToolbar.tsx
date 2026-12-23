import { Box, Breadcrumbs, Button, Chip, IconButton, InputAdornment, Link, MenuItem, Select, Stack, TextField, Tooltip, Typography } from '@mui/material'
import { ArchiveOutlined, SearchRounded, SettingsOutlined } from '@mui/icons-material'
import { Link as RouterLink } from 'react-router-dom'
import { UserAvatar } from '@/components/UserAvatar'
import { LabelChips } from '@/components/tasks/TaskBadges'
import { TaskPriorityFilter } from '@/components/tasks/TaskPriorityFilter'
import type { Label, TaskPriority } from '@/types/task'
import type { WorkspaceMember } from '@/types/workspace'

export const UNASSIGNED_FILTER = 'unassigned'

function FilterAvatar({ selected, children, onClick, label }: { selected: boolean; children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <Box
      component="button"
      type="button"
      aria-pressed={selected}
      aria-label={`Filter by ${label}`}
      onClick={onClick}
      sx={{
        p: 0,
        border: 0,
        background: 'none',
        cursor: 'pointer',
        borderRadius: '50%',
        ml: -0.5,
        boxShadow: (theme) => `0 0 0 2px ${selected ? theme.palette.primary.main : theme.palette.background.paper}`,
        transition: 'transform 120ms ease',
        '&:hover': { transform: 'translateY(-2px)', zIndex: 1 },
      }}
    >
      {children}
    </Box>
  )
}

export function BoardToolbar({
  boardName,
  workspaceName,
  search,
  onSearchChange,
  members,
  assigneeFilter,
  onToggleAssignee,
  priorityFilter,
  onPriorityFilterChange,
  onClearFilters,
  onOpenSettings,
  onBackground,
  labels,
  labelFilter,
  onLabelFilterChange,
  overdueOnly,
  onToggleOverdue,
  onOpenArchived,
}: {
  labels: Label[]
  labelFilter: string
  onLabelFilterChange: (uuid: string) => void
  overdueOnly: boolean
  onToggleOverdue: () => void
  onOpenArchived: () => void
  boardName: string
  workspaceName?: string
  search: string
  onSearchChange: (value: string) => void
  members: WorkspaceMember[]
  assigneeFilter: string[]
  onToggleAssignee: (key: string) => void
  priorityFilter: TaskPriority | ''
  onPriorityFilterChange: (priority: TaskPriority | '') => void
  onClearFilters: () => void
  onOpenSettings: () => void
  onBackground: boolean
}) {
  const hasFilters = search.trim() !== '' || assigneeFilter.length > 0 || priorityFilter !== '' || labelFilter !== '' || overdueOnly

  return (
    <Stack
      spacing={1.5}
      sx={{
        px: { xs: 2, md: 3 },
        py: 2,
        bgcolor: (theme) => onBackground
          ? (theme.palette.mode === 'dark' ? 'rgba(16, 22, 31, 0.78)' : 'rgba(255, 255, 255, 0.82)')
          : 'transparent',
        backdropFilter: onBackground ? 'blur(10px)' : undefined,
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <Stack spacing={0.25} sx={{ minWidth: 0, flex: 1 }}>
          <Breadcrumbs sx={{ fontSize: 13 }}>
            <Link component={RouterLink} to="/boards" underline="hover" color="text.secondary">
              Boards
            </Link>
            {workspaceName ? <Typography color="text.secondary" sx={{ fontSize: 13 }}>{workspaceName}</Typography> : null}
          </Breadcrumbs>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.4rem', md: '1.6rem' }, lineHeight: 1.2 }} noWrap>
            {boardName}
          </Typography>
        </Stack>
        <Tooltip title="Archived tasks" arrow>
          <IconButton onClick={onOpenArchived} aria-label="Archived tasks">
            <ArchiveOutlined />
          </IconButton>
        </Tooltip>
        <Tooltip title="Board settings" arrow>
          <IconButton onClick={onOpenSettings} aria-label="Board settings">
            <SettingsOutlined />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction="row" sx={{ alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search this board"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          sx={{ width: { xs: '100%', sm: 240 } }}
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
        <Stack direction="row" sx={{ alignItems: 'center', pl: 0.5 }}>
          {members.map((member) => (
            <FilterAvatar
              key={member.user.uuid}
              label={member.user.name}
              selected={assigneeFilter.includes(member.user.uuid)}
              onClick={() => onToggleAssignee(member.user.uuid)}
            >
              <UserAvatar user={member.user} size={32} />
            </FilterAvatar>
          ))}
          <FilterAvatar
            label="Unassigned"
            selected={assigneeFilter.includes(UNASSIGNED_FILTER)}
            onClick={() => onToggleAssignee(UNASSIGNED_FILTER)}
          >
            <UserAvatar user={null} size={32} />
          </FilterAvatar>
        </Stack>
        <TaskPriorityFilter value={priorityFilter} onChange={onPriorityFilterChange} />
        {labels.length ? (
          <Select size="small" displayEmpty value={labelFilter} onChange={(event) => onLabelFilterChange(event.target.value)} inputProps={{ 'aria-label': 'Filter by label' }} sx={{ minWidth: 130 }}>
            <MenuItem value="">All labels</MenuItem>
            {labels.map((label) => (
              <MenuItem key={label.uuid} value={label.uuid}><LabelChips labels={[label]} /></MenuItem>
            ))}
          </Select>
        ) : null}
        <Chip label="Overdue" variant={overdueOnly ? 'filled' : 'outlined'} color={overdueOnly ? 'error' : 'default'} onClick={onToggleOverdue} aria-pressed={overdueOnly} />
        {hasFilters ? (
          <Button size="small" onClick={onClearFilters} sx={{ minHeight: 32 }}>
            Clear filters
          </Button>
        ) : null}
      </Stack>
    </Stack>
  )
}
