import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import {
  AttachFileRounded,
  DeleteOutlineRounded,
  DescriptionOutlined,
  DownloadRounded,
  PictureAsPdfOutlined,
  TableChartOutlined,
} from '@mui/icons-material'
import { useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { downloadTaskAttachmentContent } from '@/services/boardService'
import { notifyError } from '@/services/toastService'
import type { TaskAttachment } from '@/types/task'

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function FileIcon({ attachment }: { attachment: TaskAttachment }) {
  const extension = (attachment.extension ?? '').toLowerCase()
  if (attachment.mime_type?.includes('pdf') || extension === 'pdf') return <PictureAsPdfOutlined color="error" />
  if (['csv', 'xls', 'xlsx'].includes(extension)) return <TableChartOutlined color="success" />
  return <DescriptionOutlined color="action" />
}

/**
 * Attachment tiles with image thumbnails (fetched with auth), drag-and-drop or click to upload.
 */
export function TaskAttachments({
  taskUuid,
  attachments,
  onUpload,
  onDelete,
}: {
  taskUuid: string
  attachments: TaskAttachment[]
  onUpload: (files: File[]) => Promise<void>
  onDelete: (attachmentUuid: string) => Promise<void>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [toDelete, setToDelete] = useState<TaskAttachment | null>(null)
  const [deleting, setDeleting] = useState(false)

  const previewCache = useRef<Record<string, string>>({})

  useEffect(() => {
    let cancelled = false
    const missing = attachments.filter((entry) => entry.is_image && !previewCache.current[entry.uuid])

    void (async () => {
      for (const attachment of missing) {
        try {
          const url = URL.createObjectURL(await downloadTaskAttachmentContent(taskUuid, attachment.uuid))
          previewCache.current[attachment.uuid] = url
          if (!cancelled) setPreviews({ ...previewCache.current })
        } catch {
          // Tile falls back to a file icon.
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [attachments, taskUuid])

  useEffect(() => {
    const cache = previewCache.current
    return () => Object.values(cache).forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const upload = async (files: File[]) => {
    if (files.length === 0) return
    setUploading(true)
    try {
      await onUpload(files)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const download = async (attachment: TaskAttachment) => {
    try {
      const url = URL.createObjectURL(await downloadTaskAttachmentContent(taskUuid, attachment.uuid))
      const link = document.createElement('a')
      link.href = url
      link.download = attachment.original_name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch {
      notifyError('Could not download the attachment.')
    }
  }

  return (
    <Stack
      spacing={1}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('Files')) {
          event.preventDefault()
          setDragging(true)
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        void upload(Array.from(event.dataTransfer.files))
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, flex: 1 }}>
          Attachments {attachments.length ? <Typography component="span" variant="subtitle2" color="text.secondary">({attachments.length})</Typography> : null}
        </Typography>
        <Button size="small" startIcon={<AttachFileRounded />} onClick={() => inputRef.current?.click()} disabled={uploading} sx={{ minHeight: 32 }}>
          {uploading ? 'Uploading…' : 'Attach'}
        </Button>
        <input ref={inputRef} type="file" multiple hidden onChange={(event) => void upload(Array.from(event.target.files ?? []))} />
      </Stack>

      {attachments.length === 0 ? (
        <Box
          onClick={() => inputRef.current?.click()}
          sx={{
            border: '1px dashed',
            borderColor: dragging ? 'primary.main' : 'divider',
            bgcolor: dragging ? 'action.hover' : 'transparent',
            borderRadius: '8px',
            py: 2,
            textAlign: 'center',
            color: 'text.secondary',
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          Drop files here or click to attach
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 1,
            outline: dragging ? '2px dashed' : 'none',
            outlineColor: 'primary.main',
            borderRadius: '8px',
          }}
        >
          {attachments.map((attachment) => (
            <Box
              key={attachment.uuid}
              sx={{
                position: 'relative',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '8px',
                overflow: 'hidden',
                bgcolor: 'background.paper',
                '&:hover .attachment-actions': { opacity: 1 },
              }}
            >
              <Box
                onClick={() => void download(attachment)}
                sx={{
                  height: 88,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  bgcolor: 'action.hover',
                  background: previews[attachment.uuid] ? `center / cover no-repeat url(${previews[attachment.uuid]})` : undefined,
                }}
              >
                {previews[attachment.uuid] ? null : <FileIcon attachment={attachment} />}
              </Box>
              <Box sx={{ px: 1, py: 0.75 }}>
                <Typography variant="caption" noWrap component="div" sx={{ fontWeight: 600 }} title={attachment.original_name}>
                  {attachment.original_name}
                </Typography>
                <Typography variant="caption" color="text.secondary">{formatSize(attachment.size_bytes)}</Typography>
              </Box>
              <Stack
                className="attachment-actions"
                direction="row"
                sx={{ position: 'absolute', top: 4, right: 4, opacity: { xs: 1, md: 0 }, transition: 'opacity 120ms ease', bgcolor: 'background.paper', borderRadius: '6px', boxShadow: 1 }}
              >
                <Tooltip title="Download">
                  <IconButton size="small" onClick={() => void download(attachment)} aria-label={`Download ${attachment.original_name}`}>
                    <DownloadRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" onClick={() => setToDelete(attachment)} aria-label={`Delete ${attachment.original_name}`}>
                    <DeleteOutlineRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Box>
          ))}
        </Box>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete attachment?"
        description={toDelete ? `"${toDelete.original_name}" will be permanently deleted.` : ''}
        confirmLabel="Delete"
        confirmColor="error"
        isLoading={deleting}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return
          setDeleting(true)
          try {
            await onDelete(toDelete.uuid)
            setToDelete(null)
          } finally {
            setDeleting(false)
          }
        }}
      />
    </Stack>
  )
}
