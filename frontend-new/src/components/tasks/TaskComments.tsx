import { Box, Button, Link, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { UserAvatar } from '@/components/UserAvatar'
import { markdownSx } from '@/components/tasks/markdownSx'
import { formatRelative } from '@/components/tasks/formatRelative'
import type { TaskComment } from '@/types/task'

function CommentEditor({
  initial = '',
  placeholder,
  submitLabel,
  autoFocus = false,
  onSubmit,
  onCancel,
}: {
  initial?: string
  placeholder: string
  submitLabel: string
  autoFocus?: boolean
  onSubmit: (comment: string) => Promise<void>
  onCancel?: () => void
}) {
  const [value, setValue] = useState(initial)
  const [focused, setFocused] = useState(autoFocus)
  const [saving, setSaving] = useState(false)
  const expanded = focused || value.length > 0 || Boolean(onCancel)

  const submit = async () => {
    if (!value.trim() || saving) return
    setSaving(true)
    try {
      await onSubmit(value.trim())
      setValue('')
      setFocused(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Stack spacing={1} sx={{ flex: 1 }}>
      <TextField
        multiline
        autoFocus={autoFocus}
        minRows={expanded ? 3 : 1}
        fullWidth
        size="small"
        value={value}
        placeholder={placeholder}
        disabled={saving}
        onFocus={() => setFocused(true)}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit()
          if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel?.()
          }
        }}
        slotProps={{ input: { sx: { borderRadius: '8px' } } }}
      />
      {expanded ? (
        <Stack direction="row" spacing={1}>
          <Button size="small" variant="contained" disabled={!value.trim() || saving} onClick={() => void submit()} sx={{ minHeight: 32 }}>
            {saving ? 'Saving…' : submitLabel}
          </Button>
          <Button
            size="small"
            sx={{ minHeight: 32 }}
            onClick={() => {
              setValue(initial)
              setFocused(false)
              onCancel?.()
            }}
          >
            Cancel
          </Button>
        </Stack>
      ) : null}
    </Stack>
  )
}

export function TaskComments({
  comments,
  currentUser,
  onAdd,
  onEdit,
  onDelete,
}: {
  comments: TaskComment[]
  currentUser?: { uuid: string; name: string } | null
  onAdd: (comment: string) => Promise<void>
  onEdit: (uuid: string, comment: string) => Promise<void>
  onDelete: (uuid: string) => Promise<void>
}) {
  const [editingUuid, setEditingUuid] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<TaskComment | null>(null)
  const [deleting, setDeleting] = useState(false)
  const newestFirst = [...comments].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Activity</Typography>
      <Stack direction="row" spacing={1.5}>
        <UserAvatar user={currentUser} size={32} showTooltip={false} />
        <CommentEditor placeholder="Add a comment…" submitLabel="Save" onSubmit={onAdd} />
      </Stack>

      {newestFirst.map((comment) => (
        <Stack key={comment.uuid} direction="row" spacing={1.5}>
          <UserAvatar user={comment.user} size={32} />
          <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{comment.user?.name ?? 'Unknown user'}</Typography>
              <Typography variant="caption" color="text.secondary" title={new Date(comment.created_at).toLocaleString()}>
                {formatRelative(comment.created_at)}
                {comment.updated_at !== comment.created_at ? ' · edited' : ''}
              </Typography>
            </Stack>
            {editingUuid === comment.uuid ? (
              <CommentEditor
                autoFocus
                initial={comment.comment}
                placeholder="Edit comment"
                submitLabel="Save"
                onSubmit={async (value) => {
                  await onEdit(comment.uuid, value)
                  setEditingUuid(null)
                }}
                onCancel={() => setEditingUuid(null)}
              />
            ) : (
              <>
                <Box sx={{ ...markdownSx, fontSize: '0.9rem' }}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{comment.comment}</ReactMarkdown>
                </Box>
                {comment.user?.uuid === currentUser?.uuid ? (
                  <Stack direction="row" spacing={1.5}>
                    <Link component="button" variant="caption" color="text.secondary" underline="hover" onClick={() => setEditingUuid(comment.uuid)}>
                      Edit
                    </Link>
                    <Link component="button" variant="caption" color="text.secondary" underline="hover" onClick={() => setToDelete(comment)}>
                      Delete
                    </Link>
                  </Stack>
                ) : null}
              </>
            )}
          </Stack>
        </Stack>
      ))}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete comment?"
        description="This comment will be permanently deleted."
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
