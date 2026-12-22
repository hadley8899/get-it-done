import { CircularProgress, Stack } from '@mui/material'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'

export function ProtectedRoute() {
  const auth = useAuth()
  const location = useLocation()

  if (auth.isInitializing) {
    return (
      <Stack sx={{ minHeight: '50vh', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Stack>
    )
  }

  if (!auth.isAuthenticated) {
    const returnUrl = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />
  }

  const changingPassword = location.pathname === '/user/replace-temporary-password'
  if (auth.user?.must_change_password && !changingPassword && location.pathname !== '/user/logout') {
    return <Navigate to="/user/replace-temporary-password" replace />
  }

  if (changingPassword && !auth.user?.must_change_password) {
    return <Navigate to="/workspaces" replace />
  }

  return <Outlet />
}
