import { Autocomplete, Button, Chip, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { DEFAULT_PREFERENCES, usePreferences } from '@/hooks/usePreferences'
import { notifySuccess } from '@/services/toastService'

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
          My work on the dashboard treats a task as finished when its column's name contains one of these words or phrases
          (whole words, any case). For example, "done" matches <i>Done</i> and <i>Done this week</i> but not <i>Undone</i>.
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
    </SettingsPanel>
  )
}
