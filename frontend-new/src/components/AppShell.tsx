import { useEffect, useMemo, useState } from 'react'
import {
  AddRounded,
  AutoStoriesRounded,
  CalendarMonthRounded,
  SearchRounded,
  DashboardRounded,
  DarkModeRounded,
  ExpandMoreRounded,
  FeedbackOutlined,
  FolderRounded,
  LightModeRounded,
  LogoutRounded,
  MenuRounded,
  RefreshRounded,
  SettingsRounded,
  WorkspacesRounded,
  TaskAltRounded,
} from '@mui/icons-material'
import {
  Avatar,
  AppBar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { QuickCaptureDialog } from '@/components/capture/QuickCaptureDialog'
import { NotificationBell } from '@/components/NotificationBell'
import { FeedbackDialog } from '@/components/FeedbackDialog'
import { saveUserPreferences } from '@/services/userSettingsService'
import { useColorMode } from '@/theme/colorMode'
import { notifySuccess } from '@/services/toastService'
import {
  ACTIVE_WORKSPACE_CHANGED_EVENT,
  fetchWorkspaces,
  getStoredActiveWorkspace,
  setStoredActiveWorkspace,
} from '@/services/workspaceService'
import type { Workspace } from '@/types/workspace'

const navigationItems = [
  { label: 'Dashboard', to: '/dashboard', icon: <DashboardRounded /> },
  { label: 'Boards', to: '/boards', icon: <FolderRounded /> },
  { label: 'Search', to: '/search', icon: <SearchRounded /> },
  { label: 'Calendar', to: '/calendar', icon: <CalendarMonthRounded /> },
  { label: 'Knowledgebases', to: '/knowledgebase', icon: <AutoStoriesRounded /> },
  { label: 'Workspaces', to: '/workspaces', icon: <WorkspacesRounded /> },
  { label: 'Settings', to: '/settings', icon: <SettingsRounded /> },
]

const drawerWidth = 240

export function AppShell() {
  const { user } = useAuth()
  const { mode, toggleMode } = useColorMode()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [activeWorkspaceUuid, setActiveWorkspaceUuid] = useState<string | null>(() => getStoredActiveWorkspace()?.uuid ?? null)
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true)
  const [workspaceMenuAnchorEl, setWorkspaceMenuAnchorEl] = useState<HTMLElement | null>(null)
  const [userMenuAnchorEl, setUserMenuAnchorEl] = useState<HTMLElement | null>(null)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'))
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const location = useLocation()
  const navigate = useNavigate()
  const activeWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.uuid === activeWorkspaceUuid) ?? null,
    [activeWorkspaceUuid, workspaces],
  )
  const avatarUrl = useMemo(() => {
    if (!user?.avatar) {
      return undefined
    }

    const base = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
    return `${base.replace(/\/$/, '')}/storage/${user.avatar}`
  }, [user?.avatar])

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith('/boards')) return 'Boards'
    if (location.pathname.startsWith('/knowledgebase')) return 'Knowledgebase'
    if (location.pathname.startsWith('/workspaces')) return 'Workspaces'
    if (location.pathname.startsWith('/settings')) return 'Settings'
    if (location.pathname.startsWith('/tasks')) return 'Tasks'
    if (location.pathname.startsWith('/search')) return 'Search'
    if (location.pathname.startsWith('/calendar')) return 'Calendar'
    return 'Dashboard'
  }, [location.pathname])

  useEffect(() => {
    document.title = `${pageTitle} · Get It Done`
  }, [pageTitle])

  useEffect(() => {
    const handleWorkspaceChanged = () => {
      setActiveWorkspaceUuid(getStoredActiveWorkspace()?.uuid ?? null)
    }

    window.addEventListener(ACTIVE_WORKSPACE_CHANGED_EVENT, handleWorkspaceChanged)
    return () => {
      window.removeEventListener(ACTIVE_WORKSPACE_CHANGED_EVENT, handleWorkspaceChanged)
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadWorkspaces() {
      try {
        const nextWorkspaces = await fetchWorkspaces()

        if (!isMounted) {
          return
        }

        setWorkspaces(nextWorkspaces)

        const storedActive = getStoredActiveWorkspace()
        if (storedActive && nextWorkspaces.some((workspace) => workspace.uuid === storedActive.uuid)) {
          setActiveWorkspaceUuid(storedActive.uuid)
        } else {
          setActiveWorkspaceUuid(null)
          setStoredActiveWorkspace(null)
        }
      } finally {
        if (isMounted) {
          setLoadingWorkspaces(false)
        }
      }
    }

    void loadWorkspaces()

    return () => {
      isMounted = false
    }
  }, [location.pathname])

  // "c" adds a task and "/" searches, unless you are typing or a dialog is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [role="listbox"]')) return
      if (event.key === 'c') {
        event.preventDefault()
        setCaptureOpen(true)
      } else if (event.key === '/') {
        event.preventDefault()
        navigate('/search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const handleRefreshWorkspaces = () => {
    setLoadingWorkspaces(true)
    void fetchWorkspaces()
      .then((nextWorkspaces) => {
        setWorkspaces(nextWorkspaces)
      })
      .finally(() => {
        setLoadingWorkspaces(false)
      })
  }

  const handleSelectWorkspace = (workspace: Workspace) => {
    setActiveWorkspaceUuid(workspace.uuid)
    setStoredActiveWorkspace(workspace)
    notifySuccess('Workspace selected successfully.')
    navigate('/boards')

    if (!isDesktop) {
      setMobileOpen(false)
    }
  }

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', px: 1.5, py: 2 }}>
      <List sx={{ display: 'grid', gap: 0.25 }}>
        {navigationItems.map((item) => {
          const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)

          return (
            <ListItemButton
              key={item.label}
              component={NavLink}
              to={item.to}
              onClick={() => {
                if (!isDesktop) {
                  setMobileOpen(false)
                }
              }}
              sx={{
                borderRadius: '8px',
                py: 0.75,
                ...(active
                  ? {
                      backgroundColor: (themeValue) => themeValue.palette.action.selected,
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': { color: 'primary.main' },
                      '& .MuiListItemText-primary': { fontWeight: 700 },
                    }
                  : {}),
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          )
        })}
      </List>

    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="transparent"
        elevation={0}
        sx={{
          backdropFilter: 'blur(18px)',
          backgroundColor: (themeValue) => themeValue.palette.background.paper,
          borderBottom: (themeValue) => `1px solid ${themeValue.palette.divider}`,
          borderRadius: 0,
          px: { xs: 1, lg: 3 },
          zIndex: (themeValue) => themeValue.zIndex.drawer + 1,
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 56, md: 60 } }}>
          {!isDesktop ? (
            <IconButton onClick={() => setMobileOpen((prev) => !prev)} size="large">
              <MenuRounded />
            </IconButton>
          ) : null}
          <Stack
            component={NavLink}
            to="/dashboard"
            direction="row"
            spacing={1}
            sx={{ ml: isDesktop ? 0 : 1, alignItems: 'center', color: 'text.primary', textDecoration: 'none' }}
          >
            <Box sx={{ width: 28, height: 28, borderRadius: '8px', bgcolor: 'primary.main', color: 'primary.contrastText', display: 'grid', placeItems: 'center' }}>
              <TaskAltRounded sx={{ fontSize: 18 }} />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.01em', display: { xs: 'none', sm: 'block' } }}>
              Get It Done
            </Typography>
          </Stack>
          <Box sx={{ flexGrow: 1 }} />
          <Tooltip title="New task (press c)" arrow>
            <IconButton color="primary" onClick={() => setCaptureOpen(true)} aria-label="New task" disabled={!workspaces.length}>
              <AddRounded />
            </IconButton>
          </Tooltip>
          <NotificationBell />
          <Button
            color="inherit"
            variant="outlined"
            size={isSmallScreen ? 'small' : 'medium'}
            startIcon={isSmallScreen ? undefined : <WorkspacesRounded />}
            endIcon={
              <ExpandMoreRounded
                sx={{
                  transform: workspaceMenuAnchorEl ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 120ms ease',
                }}
              />
            }
            aria-haspopup="menu"
            aria-expanded={Boolean(workspaceMenuAnchorEl)}
            onClick={(event) => setWorkspaceMenuAnchorEl(event.currentTarget)}
            sx={{
              mr: 1,
              minWidth: { xs: 0, sm: 220 },
              maxWidth: { xs: 104, sm: 320 },
              px: { xs: 1, sm: 1.5 },
              justifyContent: 'flex-start',
              borderColor: 'divider',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {isSmallScreen
              ? (activeWorkspace?.name ?? 'Workspace')
              : (activeWorkspace?.name ?? (loadingWorkspaces ? 'Loading workspaces...' : 'Select workspace'))}
          </Button>
          <IconButton
            onClick={() => {
              const next = mode === 'dark' ? 'light' : 'dark'
              toggleMode()
              void saveUserPreferences({ theme: next }).catch(() => undefined)
            }}
            aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            // Phones have no room for it; the theme is also under Settings.
            sx={{ mr: 0.5, display: { xs: 'none', sm: 'inline-flex' } }}
          >
            {mode === 'dark' ? <LightModeRounded /> : <DarkModeRounded />}
          </IconButton>
          {user ? (
            <Button
              color="inherit"
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={Boolean(userMenuAnchorEl)}
              onClick={(event) => setUserMenuAnchorEl(event.currentTarget)}
              endIcon={
                <ExpandMoreRounded
                  sx={{
                    display: { xs: 'none', sm: 'block' },
                    transform: userMenuAnchorEl ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 120ms ease',
                  }}
                />
              }
              sx={{ minWidth: 0, px: { xs: 0.5, sm: 1 }, gap: 0.5 }}
            >
              <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' }, fontWeight: 600, mr: 0.75 }}>
                {user.name}
              </Typography>
              <Avatar src={avatarUrl} sx={{ width: 32, height: 32 }}>
                {user.name.charAt(0).toUpperCase()}
              </Avatar>
            </Button>
          ) : null}
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={userMenuAnchorEl}
        open={Boolean(userMenuAnchorEl)}
        onClose={() => setUserMenuAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 220, mt: 0.5 } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {user?.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {user?.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setUserMenuAnchorEl(null)
            navigate('/settings/profile')
          }}
        >
          <ListItemIcon>
            <SettingsRounded fontSize="small" />
          </ListItemIcon>
          Settings
        </MenuItem>
        <MenuItem
          onClick={() => {
            setUserMenuAnchorEl(null)
            setFeedbackOpen(true)
          }}
        >
          <ListItemIcon>
            <FeedbackOutlined fontSize="small" />
          </ListItemIcon>
          Send feedback
        </MenuItem>
        <MenuItem
          onClick={() => {
            setUserMenuAnchorEl(null)
            navigate('/user/logout')
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            <LogoutRounded fontSize="small" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>

      <Menu
        anchorEl={workspaceMenuAnchorEl}
        open={Boolean(workspaceMenuAnchorEl)}
        onClose={() => setWorkspaceMenuAnchorEl(null)}
      >
        <MenuItem
          onClick={() => {
            setWorkspaceMenuAnchorEl(null)
            void handleRefreshWorkspaces()
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <RefreshRounded fontSize="small" />
            <span>Refresh</span>
          </Stack>
        </MenuItem>
        <MenuItem
          onClick={() => {
            setWorkspaceMenuAnchorEl(null)
            navigate('/workspaces/create')
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <AddRounded fontSize="small" />
            <span>New workspace</span>
          </Stack>
        </MenuItem>
        <Divider />
        {workspaces.map((workspace) => (
          <MenuItem
            key={workspace.uuid}
            selected={workspace.uuid === activeWorkspaceUuid}
            onClick={() => {
              handleSelectWorkspace(workspace)
              setWorkspaceMenuAnchorEl(null)
            }}
          >
            {workspace.name}
          </MenuItem>
        ))}
      </Menu>

      {feedbackOpen ? <FeedbackDialog onClose={() => setFeedbackOpen(false)} /> : null}

      <QuickCaptureDialog open={captureOpen && workspaces.length > 0} workspaces={workspaces} onClose={() => setCaptureOpen(false)} />

      <Box component="nav" sx={{ width: { lg: drawerWidth }, flexShrink: { lg: 0 } }}>
        <Drawer
          variant={isDesktop ? 'permanent' : 'temporary'}
          open={isDesktop ? true : mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            '& .MuiDrawer-paper': {
              width: drawerWidth,
              borderRight: (themeValue) => `1px solid ${themeValue.palette.divider}`,
              borderRadius: 0,
              backgroundColor: (themeValue) => themeValue.palette.background.paper,
            },
          }}
        >
          <Toolbar sx={{ minHeight: { xs: 56, md: 60 } }} />
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          px: { xs: 2, md: 4 },
          py: { xs: 3, md: 4 },
          width: { lg: `calc(100% - ${drawerWidth}px)` },
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 56, md: 60 } }} />
        <Box sx={{ mt: 1 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
