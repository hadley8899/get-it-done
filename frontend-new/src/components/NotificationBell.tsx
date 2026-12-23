import { Badge, Box, Button, Divider, IconButton, ListItemButton, Popover, Stack, Typography } from '@mui/material'
import { NotificationsNoneRounded } from '@mui/icons-material'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { formatRelative } from '@/components/tasks/formatRelative'
import { fetchNotifications, markNotificationsRead, type AppNotification } from '@/services/taskService'

const POLL_MS = 60_000

/** Unread count and recent notices; checked every minute and on each page change. */
export function NotificationBell() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [items, setItems] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState(0)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const load = useCallback(() => {
    void fetchNotifications()
      .then((result) => {
        setItems(result.data)
        setUnread(result.unread_count)
      })
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    load()
    const timer = window.setInterval(() => {
      if (!document.hidden) load()
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [load, pathname])

  const open = (item: AppNotification) => {
    setAnchor(null)
    if (!item.read_at) void markNotificationsRead(item.id).then(load).catch(() => undefined)
    navigate(`/tasks/${item.reference}`)
  }

  return (
    <>
      <IconButton aria-label={unread ? `${unread} unread notifications` : 'Notifications'} onClick={(event) => { setAnchor(event.currentTarget); load() }}>
        <Badge badgeContent={unread} color="error">
          <NotificationsNoneRounded />
        </Badge>
      </IconButton>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxWidth: '95vw' } } }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ flex: 1, fontWeight: 700 }}>Notifications</Typography>
          {unread ? <Button size="small" onClick={() => void markNotificationsRead().then(load).catch(() => undefined)}>Mark all read</Button> : null}
        </Stack>
        <Divider />
        {items.length === 0 ? (
          <Typography color="text.secondary" variant="body2" sx={{ p: 2 }}>Nothing yet.</Typography>
        ) : (
          items.map((item) => (
            <ListItemButton key={item.id} onClick={() => open(item)} sx={{ alignItems: 'flex-start', gap: 1 }}>
              <Box sx={{ width: 8, height: 8, mt: 0.75, flexShrink: 0, borderRadius: '50%', bgcolor: item.read_at ? 'transparent' : 'primary.main' }} />
              <Stack sx={{ minWidth: 0 }}>
                <Typography variant="body2">
                  <b>{item.actor}</b> {item.kind === 'assigned' ? 'assigned you' : 'commented on'} {item.reference} {item.task_name}
                </Typography>
                {item.excerpt ? <Typography variant="caption" color="text.secondary" noWrap>{item.excerpt}</Typography> : null}
                <Typography variant="caption" color="text.secondary">{formatRelative(item.created_at)}</Typography>
              </Stack>
            </ListItemButton>
          ))
        )}
      </Popover>
    </>
  )
}
