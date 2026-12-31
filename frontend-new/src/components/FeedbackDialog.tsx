import { useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { Controller, useForm } from 'react-hook-form'
import { sendFeedback, type FeedbackKind } from '@/services/feedbackService'

const kinds: Record<FeedbackKind, string> = { problem: 'Something is not working', idea: 'An idea', other: 'Something else' }

export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const [sent, setSent] = useState(false)
  const { control, register, handleSubmit, getValues, formState: { isSubmitting } } = useForm<{ kind: FeedbackKind; message: string }>({
    defaultValues: { kind: 'problem', message: '' },
  })

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      aria-labelledby="feedback-title"
      onClose={(_, reason) => {
        if (reason === 'escapeKeyDown' || sent || !getValues('message').trim()) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit(async ({ kind, message }) => {
          try {
            await sendFeedback(kind, message.trim())
            setSent(true)
          } catch {
            // The API client displays server errors and the form stays open for retry.
          }
        })}
      >
        <DialogTitle id="feedback-title">Send feedback</DialogTitle>
        <DialogContent>
          {sent ? (
            <Alert severity="success">Thank you. We have got your message.</Alert>
          ) : (
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Controller
                name="kind"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="What is it about?">
                    {Object.entries(kinds).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
                  </TextField>
                )}
              />
              <TextField
                {...register('message', { validate: (value) => value.trim() !== '' })}
                label="Your message"
                multiline
                minRows={5}
                autoFocus
                required
                slotProps={{ htmlInput: { maxLength: 5000 } }}
              />
              <Typography variant="body2" color="textSecondary">
                We also get your name, email address, the page you are on and your browser type.
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{sent ? 'Close' : 'Cancel'}</Button>
          {!sent ? (
            <Button type="submit" variant="contained" disabled={isSubmitting}>
              {isSubmitting ? 'Sending…' : 'Send'}
            </Button>
          ) : null}
        </DialogActions>
      </form>
    </Dialog>
  )
}
