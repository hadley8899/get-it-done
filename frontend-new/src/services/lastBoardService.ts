import type { Workspace } from '@/types/workspace'

const LAST_BOARD_KEY = 'lastBoard'

export type LastBoard = { boardUuid: string; workspace: Workspace }

/** Remembers the board just opened, for the "open my last board" landing page preference. */
export const rememberLastBoard = (boardUuid: string, workspace: Workspace) => {
  localStorage.setItem(LAST_BOARD_KEY, JSON.stringify({ boardUuid, workspace } satisfies LastBoard))
}

export const forgetLastBoard = (boardUuid: string) => {
  if (getLastBoard()?.boardUuid === boardUuid) {
    localStorage.removeItem(LAST_BOARD_KEY)
  }
}

export const getLastBoard = (): LastBoard | null => {
  try {
    const stored = JSON.parse(localStorage.getItem(LAST_BOARD_KEY) ?? 'null') as LastBoard | null
    return stored?.boardUuid && stored.workspace?.uuid ? stored : null
  } catch {
    return null
  }
}
