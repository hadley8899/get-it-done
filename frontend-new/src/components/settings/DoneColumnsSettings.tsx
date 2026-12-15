import { Autocomplete, Button, Chip, Divider, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { DEFAULT_PREFERENCES, usePreferences } from '@/hooks/usePreferences'
import { notifySuccess } from '@/services/toastService'

const HIDE_AFTER_OPTIONS = [
  { days: 7, label: 'After 7 days' },
  { days: 14, label: 'After 14 days' },
  { days: 30, label: 'After 30 days' },
  { days: 90, label: 'After 90 days' },
  { days: 0, label: 'Never' },
]

const MAX_WORDS = 20
const VALID_WORD = /^[\p{L}\p{N} ]{1,40}$/u

const normalise = (words: string[]) => [...new Set(words.map((word) => word.trim().toLowerCase()).filter(Boolean))]
const sameWords = (a: string[], b: string[]) => a.length === b.length && a.every((word, index) => word === b[index])

export function DoneColumnsSettings() {
  const { preferences, save } = usePreferences()
  const saved = preferences.done_words
  const [draft, setDraft] = useState<string[] | null>(null)
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const words = draft ?? saved
  const [savingHideAfter, setSavingHideAfter] = useState(false)

  const saveHideAfter = async (days: number) => {
    setSavingHideAfter(true)
    try {
      await save({ hide_done_after_days: days })
      notifySuccess(days ? `Finished tasks will be hidden after ${days} days.` : 'Finished tasks will stay on the board.')
    } catch {
      // The API client shows the error.
    } finally {
      setSavingHideAfter(false)
    }
  }

  const change = (next: string[]) => {
    const cleaned = normalise(next)
    const invalid = cleaned.find((word) => !VALID_WORD.test(word))
    if (invalid) {
      setError(`"${invalid}" can only contain letters, numbers and spaces.`)
      return
    }
    if (cleaned.length > MAX_WORDS) {
      setError(`Use at most ${MAX_WORDS} words.`)
      return
    }
    setError(null)
    setDraft(cleaned)
  }

  const persist = async (next: string[]) => {
    setSaving(true)
    try {
      await save({ done_words: next })
      setDraft(null)
      notifySuccess('Done columns saved.')
    } catch {
      // The API client shows the error.
    } finally {
      setSaving(false)
    }
  }

  const isDefault = sameWords(saved, DEFAULT_PREFERENCES.done_words)

  return (
    <SettingsPanel
      title="Done columns"
      description={
        <>
          A column counts as done when its name contains one of these words or phrases (whole words, any case). My work
          treats its tasks as finished, and boards hide its older tasks. For example, "done" matches <i>Done</i> and <i>Done this week</i> but not <i>Undone</i>.
        </>
      }
    >
      <Autocomplete
        multiple
        freeSolo
        options={[]}
        value={words}
        inputValue={input}
        onInputChange={(_, value) => setInput(value)}
        onChange={(_, value) => change(value as string[])}
        renderValue={(value, getItemProps) =>
          value.map((word, index) => <Chip {...getItemProps({ index })} key={word} label={word} size="small" />)
        }
        renderInput={(params) => (
          <TextField
            {...params}
            label="Words that mean done"
            placeholder={words.length ? 'Add another and press Enter' : 'Type a word and press Enter'}
            error={Boolean(error)}
            helperText={error ?? 'Press Enter after each word or phrase.'}
            onBlur={() => {
              if (input.trim()) {
                change([...words, input])
                setInput('')
              }
            }}
          />
        )}
      />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
          {isDefault && draft === null ? 'Using the default words.' : null}
        </Typography>
        {!isDefault || draft !== null ? (
          <Button size="small" color="inherit" disabled={saving} onClick={() => void persist(DEFAULT_PREFERENCES.done_words)}>
            Reset to defaults
          </Button>
        ) : null}
        <Button
          variant="contained"
          size="small"
          disabled={saving || draft === null || draft.length === 0 || sameWords(draft, saved)}
          onClick={() => draft && void persist(draft)}
        >
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </Stack>
      <Divider />
      <Stack spacing={1}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Hide finished tasks on boards
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Keeps done columns short. Tasks are hidden from the board, not deleted: use <i>View all</i> at the bottom of the column
          to browse and search them.
        </Typography>
        <TextField
          select
          size="small"
          label="Hide a task"
          value={preferences.hide_done_after_days}
          disabled={savingHideAfter}
          onChange={(event) => void saveHideAfter(Number(event.target.value))}
          sx={{ maxWidth: 260 }}
        >
          {HIDE_AFTER_OPTIONS.map((option) => (
            <MenuItem key={option.days} value={option.days}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
    </SettingsPanel>
  )
}
