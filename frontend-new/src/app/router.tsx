import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { HomeRedirect } from '@/components/HomeRedirect'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { PublicOnlyRoute } from '@/components/PublicOnlyRoute'

/**
 * Loads a page module only when its route is first visited, so the initial bundle stays small.
 */
function page<Module extends Record<string, unknown>>(load: () => Promise<Module>, exportName: keyof Module & string) {
  return async () => ({ Component: (await load())[exportName] as ComponentType })
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <HomeRedirect />,
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { path: 'dashboard', lazy: page(() => import('@/pages/DashboardPage'), 'DashboardPage') },
          { path: 'workspaces', lazy: page(() => import('@/pages/WorkspacesPage'), 'WorkspacesPage') },
          { path: 'workspaces/create', lazy: page(() => import('@/pages/CreateWorkspacePage'), 'CreateWorkspacePage') },
          { path: 'workspaces/update/:uuid', lazy: page(() => import('@/pages/UpdateWorkspacePage'), 'UpdateWorkspacePage') },
          { path: 'workspaces/invites', lazy: page(() => import('@/pages/WorkspaceInvitesPage'), 'WorkspaceInvitesPage') },
          { path: 'tasks', element: <Navigate to="/dashboard" replace /> },
          { path: 'tasks/all', element: <Navigate to="/dashboard" replace /> },
          { path: 'tasks/my-assigned-tasks', element: <Navigate to="/dashboard" replace /> },
          { path: 'tasks/created-by-me', element: <Navigate to="/dashboard" replace /> },
          { path: 'tasks/:reference', lazy: page(() => import('@/pages/TaskDetailsPage'), 'TaskDetailsPage') },
          { path: 'search', lazy: page(() => import('@/pages/SearchPage'), 'SearchPage') },
          { path: 'calendar', lazy: page(() => import('@/pages/CalendarPage'), 'CalendarPage') },
          { path: 'boards', lazy: page(() => import('@/pages/BoardsPage'), 'BoardsPage') },
          { path: 'boards/create', lazy: page(() => import('@/pages/CreateBoardPage'), 'CreateBoardPage') },
          { path: 'boards/board-templates', lazy: page(() => import('@/pages/BoardTemplatesPage'), 'BoardTemplatesPage') },
          { path: 'boards/:uuid', lazy: page(() => import('@/pages/BoardDetailsPage'), 'BoardDetailsPage') },
          { path: 'knowledgebase', lazy: page(() => import('@/pages/KnowledgebasePage'), 'KnowledgebasePage') },
          { path: 'knowledgebase/category/create', lazy: page(() => import('@/pages/CreateKnowledgebaseCategoryPage'), 'CreateKnowledgebaseCategoryPage') },
          { path: 'knowledgebase/category/update/:uuid', lazy: page(() => import('@/pages/UpdateKnowledgebaseCategoryPage'), 'UpdateKnowledgebaseCategoryPage') },
          { path: 'knowledgebase/category/:uuid', lazy: page(() => import('@/pages/KnowledgebaseCategoryPage'), 'KnowledgebaseCategoryPage') },
          { path: 'settings', element: <Navigate to="/settings/profile" replace /> },
          { path: 'settings/user', element: <Navigate to="/settings/profile" replace /> },
          { path: 'settings/:section', lazy: page(() => import('@/pages/SettingsPage'), 'SettingsPage') },
        ],
      },
    ],
  },
  {
    path: '/',
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', lazy: page(() => import('@/pages/auth/LoginPage'), 'LoginPage') },
      { path: '/user/register', lazy: page(() => import('@/pages/auth/RegisterPage'), 'RegisterPage') },
      { path: '/user/forgot-password', lazy: page(() => import('@/pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage') },
      { path: '/user/forgot-password-confirm/:token', lazy: page(() => import('@/pages/auth/ForgotPasswordConfirmPage'), 'ForgotPasswordConfirmPage') },
    ],
  },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      { path: '/user/logout', lazy: page(() => import('@/pages/auth/LogoutPage'), 'LogoutPage') },
      {
        path: '/user/replace-temporary-password',
        lazy: page(() => import('@/pages/auth/ReplaceTemporaryPasswordPage'), 'ReplaceTemporaryPasswordPage'),
      },
    ],
  },
  { path: '*', lazy: page(() => import('@/pages/NotFoundPage'), 'NotFoundPage') },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
