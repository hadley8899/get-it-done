import { useEffect, useState } from 'react'
import { fetchBoardCover } from '@/services/boardService'

/**
 * Loads a board's private cover image as an object URL (it needs the auth header,
 * so it can't be used directly as an <img> src). Returns null while loading or when absent.
 */
export function useBoardCover(workspaceUuid: string | null | undefined, boardUuid: string, hasCover: boolean | undefined, version?: string) {
  const [cover, setCover] = useState<{ key: string; url: string } | null>(null)
  const key = `${workspaceUuid}:${boardUuid}:${version ?? ''}`

  useEffect(() => {
    if (!hasCover || !workspaceUuid) {
      return
    }

    const controller = new AbortController()
    let objectUrl: string | undefined

    void fetchBoardCover(workspaceUuid, boardUuid, controller.signal)
      .then((blob) => {
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob)
          setCover({ key, url: objectUrl })
        }
      })
      .catch(() => undefined)

    return () => {
      controller.abort()
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [boardUuid, hasCover, key, workspaceUuid])

  return hasCover && cover?.key === key ? cover.url : null
}
