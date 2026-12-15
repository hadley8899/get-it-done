import { Box, Button, Stack, Tooltip, Typography } from '@mui/material'
import { AddPhotoAlternateOutlined, BlockRounded, CheckRounded } from '@mui/icons-material'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { BOARD_BACKGROUND_PRESETS } from '@/components/boards/boardBackgrounds'
import { notifyError } from '@/services/toastService'

export type BackgroundChoice = {
  presetKey: string | null
  /** A newly picked image to upload. */
  image: File | null
  /** Remove the existing uploaded image. */
  removeImage: boolean
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

function Swatch({
  label,
  selected,
  disabled,
  background,
  onClick,
  children,
}: {
  label: string
  selected: boolean
  disabled?: boolean
  background?: string
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <Tooltip title={label} arrow>
      <Box
        component="button"
        type="button"
        aria-label={label}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onClick}
        sx={{
          width: 76,
          height: 48,
          borderRadius: '8px',
          border: '1px solid',
          borderColor: 'divider',
          background: background ?? undefined,
          bgcolor: background ? undefined : 'action.hover',
          color: background ? '#fff' : 'text.secondary',
          display: 'grid',
          placeItems: 'center',
          cursor: disabled ? 'default' : 'pointer',
          p: 0,
          outline: selected ? '2px solid' : 'none',
          outlineColor: 'primary.main',
          outlineOffset: 2,
          opacity: disabled ? 0.6 : 1,
        }}
      >
        {selected && background ? <CheckRounded sx={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.5))' }} /> : children}
      </Box>
    </Tooltip>
  )
}

/**
 * Pick a board background: an uploaded photo, one of the preset gradients, or none.
 */
export function BoardBackgroundPicker({
  value,
  currentCoverUrl,
  disabled,
  onChange,
}: {
  value: BackgroundChoice
  currentCoverUrl: string | null
  disabled: boolean
  onChange: (value: BackgroundChoice) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const pendingUrl = useMemo(() => (value.image ? URL.createObjectURL(value.image) : null), [value.image])

  useEffect(() => () => {
    if (pendingUrl) URL.revokeObjectURL(pendingUrl)
  }, [pendingUrl])

  const imageUrl = pendingUrl ?? (value.removeImage ? null : currentCoverUrl)
  const usingImage = imageUrl !== null

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Background</Typography>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
        {imageUrl ? (
          <Swatch label="Uploaded image" selected background={`center / cover no-repeat url(${imageUrl})`} disabled={disabled} onClick={() => undefined} />
        ) : null}
        <Swatch
          label="No background"
          selected={!usingImage && value.presetKey === null}
          disabled={disabled}
          onClick={() => onChange({ presetKey: null, image: null, removeImage: Boolean(currentCoverUrl) })}
        >
          <BlockRounded fontSize="small" />
        </Swatch>
        {BOARD_BACKGROUND_PRESETS.map((preset) => (
          <Swatch
            key={preset.key}
            label={preset.label}
            background={preset.css}
            selected={!usingImage && value.presetKey === preset.key}
            disabled={disabled}
            onClick={() => onChange({ presetKey: preset.key, image: null, removeImage: Boolean(currentCoverUrl) })}
          />
        ))}
        <Swatch label="Upload image" selected={false} disabled={disabled} onClick={() => inputRef.current?.click()}>
          <AddPhotoAlternateOutlined fontSize="small" />
        </Swatch>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
          Photos look best landscape, at least 1920px wide (JPG, PNG, WebP or GIF up to 5 MB).
        </Typography>
        {usingImage ? (
          <Button size="small" color="inherit" disabled={disabled} onClick={() => onChange({ ...value, image: null, removeImage: Boolean(currentCoverUrl) })} sx={{ minHeight: 30 }}>
            Remove image
          </Button>
        ) : null}
      </Stack>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          if (file.size > MAX_IMAGE_BYTES) {
            notifyError('That image is larger than 5 MB. Please choose a smaller one.')
            return
          }
          onChange({ ...value, image: file, removeImage: false })
        }}
      />
    </Stack>
  )
}
