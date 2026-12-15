import type { Board } from '@/types/board'

/**
 * Preset backgrounds are stored in the board's `color` field as `gradient:<key>`,
 * so no extra backend column is needed. An uploaded image takes precedence.
 */
export const BOARD_BACKGROUND_PRESETS: { key: string; label: string; css: string }[] = [
  { key: 'ocean', label: 'Ocean', css: 'linear-gradient(135deg, #0b6e99 0%, #127e8f 45%, #2bb3a3 100%)' },
  { key: 'dusk', label: 'Dusk', css: 'linear-gradient(135deg, #3a2f6b 0%, #7b4f9e 50%, #d0768a 100%)' },
  { key: 'sunrise', label: 'Sunrise', css: 'linear-gradient(135deg, #f6a65b 0%, #e5715d 50%, #b94a73 100%)' },
  { key: 'forest', label: 'Forest', css: 'linear-gradient(135deg, #1f4d3a 0%, #2d8f5f 55%, #8cc084 100%)' },
  { key: 'slate', label: 'Slate', css: 'linear-gradient(135deg, #1e2a3a 0%, #3b4d66 55%, #6b7f99 100%)' },
  { key: 'sky', label: 'Sky', css: 'linear-gradient(135deg, #5aa9e6 0%, #7fc8f8 55%, #c9e8ff 100%)' },
  { key: 'sand', label: 'Sand', css: 'linear-gradient(135deg, #d9c8a9 0%, #e9dcc3 55%, #f7f1e3 100%)' },
  { key: 'midnight', label: 'Midnight', css: 'linear-gradient(135deg, #0f1724 0%, #1c2a44 50%, #31446b 100%)' },
]

const PRESET_PREFIX = 'gradient:'

export function presetKeyFromColor(color?: string | null) {
  return color?.startsWith(PRESET_PREFIX) ? color.slice(PRESET_PREFIX.length) : null
}

export function colorFromPresetKey(key: string | null) {
  return key ? `${PRESET_PREFIX}${key}` : null
}

/**
 * CSS background for a board: uploaded image first, then a preset gradient, else none.
 */
export function boardBackgroundCss(board: Pick<Board, 'color'>, coverUrl: string | null) {
  if (coverUrl) {
    return `center / cover no-repeat url(${coverUrl})`
  }

  const presetKey = presetKeyFromColor(board.color)
  return BOARD_BACKGROUND_PRESETS.find((preset) => preset.key === presetKey)?.css ?? null
}
