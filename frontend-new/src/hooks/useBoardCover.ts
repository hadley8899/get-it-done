import { useEffect, useState } from 'react'
import { fetchBoardCover } from '@/services/boardService'

export type BoardCoverImage = { url: string; width: number; height: number }

/**
 * Below this width a cover is shown only as a thumbnail; stretched across a screen it looks blurry.
 * (Images uploaded before December 2026 were cropped to 200×200 on upload.)
 */
export const MIN_BACKGROUND_WIDTH = 1200

function measure(url: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => resolve({ width: 0, height: 0 })
    image.src = url
  })
}

/**
 * Loads a board's private cover image as an object URL (it needs the auth header,
 * so it can't be used directly as an <img> src), with its pixel size. Null while loading or when absent.
 */
export function useBoardCoverImage(
  workspaceUuid: string | null | undefined,
  boardUuid: string,
  hasCover: boolean | undefined,
  version?: string,
): BoardCoverImage | null {
  const [cover, setCover] = useState<({ key: string } & BoardCoverImage) | null>(null)
  const key = `${workspaceUuid}:${boardUuid}:${version ?? ''}`

  useEffect(() => {
    if (!hasCover || !workspaceUuid) {
      return
    }

    const controller = new AbortController()
    let objectUrl: string | undefined

    void fetchBoardCover(workspaceUuid, boardUuid, controller.signal)
      .then(async (blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        const size = await measure(objectUrl)
        if (!controller.signal.aborted) {
          setCover({ key, url: objectUrl, ...size })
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

  return hasCover && cover?.key === key ? { url: cover.url, width: cover.width, height: cover.height } : null
}

/** Just the cover's object URL, for thumbnails. */
export function useBoardCover(workspaceUuid: string | null | undefined, boardUuid: string, hasCover: boolean | undefined, version?: string) {
  return useBoardCoverImage(workspaceUuid, boardUuid, hasCover, version)?.url ?? null
}
