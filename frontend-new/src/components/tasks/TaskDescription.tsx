import { Box, Button, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { markdownSx } from '@/components/tasks/markdownSx'

/**
 * Markdown description shown rendered; click to edit, then Save or Cancel (Ctrl/Cmd+Enter saves).
 */
export function TaskDescription({ value, onSave }: { value: string; onSave: (description: string) => Promise<void> | void }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const startEditing = () => {
    setDraft(value)
    setEditing(true)
  }

  const save = async () => {
    setEditing(false)
    if (draft !== value) {
      await onSave(draft)
    }
  }

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Description</Typography>
      {editing ? (
        <Stack spacing={1}>
          <TextField
            autoFocus
            multiline
            minRows={6}
            maxRows={24}
            fullWidth
            value={draft}
            placeholder="Add a description. Markdown is supported."
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                void save()
              }
              if (event.key === 'Escape') {
                event.stopPropagation()
                setEditing(false)
              }
            }}
            slotProps={{ input: { sx: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 14, borderRadius: '8px' } } }}
          />
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Button variant="contained" size="small" onClick={() => void save()} sx={{ minHeight: 32 }}>Save</Button>
            <Button size="small" onClick={() => setEditing(false)} sx={{ minHeight: 32 }}>Cancel</Button>
            <Typography variant="caption" color="text.secondary">Markdown supported · ⌘/Ctrl + Enter to save</Typography>
          </Stack>
        </Stack>
      ) : (
        <Box
          role="button"
          tabIndex={0}
          aria-label="Edit description"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) return
            startEditing()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') startEditing()
          }}
          sx={{
            ...markdownSx,
            mx: -1,
            px: 1,
            py: 0.75,
            borderRadius: '8px',
            cursor: 'text',
            minHeight: 40,
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          {value.trim() ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
          ) : (
            <Typography color="text.secondary">Add a description…</Typography>
          )}
        </Box>
      )}
    </Stack>
  )
}
