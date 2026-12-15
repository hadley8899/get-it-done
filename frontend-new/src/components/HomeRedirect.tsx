import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { getLastBoard } from '@/services/lastBoardService'
import { setStoredActiveWorkspace } from '@/services/workspaceService'

/**
 * Sends "/" to the user's chosen landing page: the dashboard, or the board they last had open.
 */
export function HomeRedirect() {
  const { user, isInitializing } = useAuth()
  const navigate = useNavigate()
  const landingPage = user?.preferences?.landing_page

  useEffect(() => {
    if (isInitializing) return
    const lastBoard = landingPage === 'last_board' ? getLastBoard() : null
    if (lastBoard) {
      setStoredActiveWorkspace(lastBoard.workspace)
      navigate(`/boards/${lastBoard.boardUuid}`, { replace: true })
    } else {
      navigate('/dashboard', { replace: true })
    }
  }, [isInitializing, landingPage, navigate])

  return null
}
