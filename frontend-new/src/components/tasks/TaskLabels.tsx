import { Autocomplete, TextField } from '@mui/material'
import { useEffect, useState } from 'react'
import { LabelChips } from '@/components/tasks/TaskBadges'
import { createLabel, fetchLabels } from '@/services/taskService'
import { LABEL_COLORS, type Label } from '@/types/task'

/** Pick labels for a task, or type a new name and press Enter to create one. */
export function TaskLabels({
  workspaceUuid,
  value,
  onChange,
}: {
  workspaceUuid: string
  value: Label[]
  onChange: (labels: Label[]) => Promise<void>
}) {
  const [options, setOptions] = useState<Label[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let current = true
    void fetchLabels(workspaceUuid)
      .then((labels) => current && setOptions(labels))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [workspaceUuid])

  const change = async (next: (Label | string)[]) => {
    setBusy(true)
    try {
      const resolved: Label[] = []
      for (const entry of next) {
        if (typeof entry !== 'string') {
          resolved.push(entry)
          continue
        }
        const name = entry.trim()
        if (!name) continue
        let label = options.find((option) => option.name.toLowerCase() === name.toLowerCase())
        if (!label) {
          label = await createLabel(workspaceUuid, { name, color: LABEL_COLORS[options.length % LABEL_COLORS.length] })
          const created = label
          setOptions((current) => [...current, created])
        }
        if (!resolved.some((entry) => entry.uuid === label!.uuid)) resolved.push(label)
      }
      await onChange(resolved)
    } catch {
      // The API client shows the error.
    } finally {
      setBusy(false)
    }
  }

  return (
    <Autocomplete
      multiple
      freeSolo
      size="small"
      disabled={busy}
      options={options}
      value={value}
      filterSelectedOptions
      getOptionLabel={(option) => (typeof option === 'string' ? option : option.name)}
      isOptionEqualToValue={(option, selected) => option.uuid === (selected as Label).uuid}
      onChange={(_, next) => void change(next)}
      renderValue={(selected, getItemProps) =>
        selected.map((label, index) => {
          const { onDelete, key, ...props } = getItemProps({ index })
          return (
            <span key={key} {...props} onClick={(event) => onDelete(event)} title="Remove label" style={{ cursor: 'pointer' }}>
              <LabelChips labels={[label as Label]} />
            </span>
          )
        })
      }
      renderInput={(params) => <TextField {...params} placeholder={value.length ? '' : 'Add label'} aria-label="Labels" />}
    />
  )
}
