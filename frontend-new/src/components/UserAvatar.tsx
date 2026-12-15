import { Avatar, Tooltip } from '@mui/material'
import { PersonOutlineRounded } from '@mui/icons-material'

const AVATAR_COLOURS = ['#0b6e99', '#6b4fbb', '#b4447a', '#c4682d', '#2d8f5f', '#127e8f', '#8a5a00', '#4a5f80']

function colourFor(seed: string) {
  let hash = 0
  for (const character of seed) {
    hash = (hash * 31 + character.charCodeAt(0)) | 0
  }
  return AVATAR_COLOURS[Math.abs(hash) % AVATAR_COLOURS.length]
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return '?'
  }
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/**
 * Small circular avatar with initials, coloured consistently per person. Shows an empty
 * placeholder for unassigned work, like Jira.
 */
export function UserAvatar({
  user,
  size = 28,
  showTooltip = true,
  emptyLabel = 'Unassigned',
  square = false,
}: {
  user?: { uuid: string; name: string } | null
  size?: number
  showTooltip?: boolean
  emptyLabel?: string
  /** Rounded square, for things like workspaces rather than people. */
  square?: boolean
}) {
  const avatar = user ? (
    <Avatar
      variant={square ? 'rounded' : 'circular'}
      sx={{ width: size, height: size, fontSize: size * 0.4, fontWeight: 700, bgcolor: colourFor(user.uuid), borderRadius: square ? '8px' : undefined }}
      aria-label={user.name}
    >
      {initialsFor(user.name)}
    </Avatar>
  ) : (
    <Avatar
      sx={{ width: size, height: size, bgcolor: 'action.selected', color: 'text.secondary' }}
      aria-label={emptyLabel}
    >
      <PersonOutlineRounded sx={{ fontSize: size * 0.65 }} />
    </Avatar>
  )

  if (!showTooltip) {
    return avatar
  }

  return (
    <Tooltip title={user?.name ?? emptyLabel} arrow>
      {avatar}
    </Tooltip>
  )
}
