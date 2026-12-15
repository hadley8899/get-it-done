import { Autocomplete, Avatar, Button, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useAuth } from '@/auth/AuthContext'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { usePreferences } from '@/hooks/usePreferences'
import { notifySuccess } from '@/services/toastService'
import { updateCurrentUser } from '@/services/userSettingsService'

type ProfileFormValues = {
  name: string
  email: string
  avatar: FileList
}

const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone
const ALL_TIMEZONES: string[] = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [browserTimezone]

function utcOffset(timezone: string) {
  try {
    const part = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((entry) => entry.type === 'timeZoneName')
    return part?.value.replace('GMT', 'UTC') ?? ''
  } catch {
    return ''
  }
}

function TimezonePanel() {
  const { timezone, save } = usePreferences()
  const [saving, setSaving] = useState(false)
  const options = useMemo(() => (ALL_TIMEZONES.includes('UTC') ? ALL_TIMEZONES : [...ALL_TIMEZONES, 'UTC']), [])

  const choose = async (next: string | null) => {
    setSaving(true)
    try {
      await save({ timezone: next })
      notifySuccess(next ? `Times now show in ${next.replace(/_/g, ' ')}.` : 'Timezone reset to the default.')
    } catch {
      // The API client shows the error.
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsPanel
      title="Timezone"
      description="Used for dates and times across the app. When unset, times show in UK time (Europe/London)."
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' } }}>
        <Autocomplete
          options={options}
          value={timezone}
          onChange={(_, value) => void choose(value)}
          disabled={saving}
          getOptionLabel={(option) => `${option.replace(/_/g, ' ')} (${utcOffset(option)})`}
          renderInput={(params) => <TextField {...params} label="Timezone" placeholder="Europe/London (default)" />}
          sx={{ width: { xs: '100%', sm: 360 } }}
        />
        {timezone !== browserTimezone ? (
          <Button size="small" disabled={saving} onClick={() => void choose(browserTimezone)}>
            Use this device's ({browserTimezone.replace(/_/g, ' ')})
          </Button>
        ) : null}
      </Stack>
    </SettingsPanel>
  )
}

function ProfilePanel() {
  const { user, refreshUser } = useAuth()
  const [saving, setSaving] = useState(false)

  const avatarUrl = useMemo(() => {
    if (!user?.avatar) return undefined
    const base = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
    return `${base.replace(/\/$/, '')}/storage/${user.avatar}`
  }, [user?.avatar])

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { isValid, isDirty, errors },
  } = useForm<ProfileFormValues>({
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '' },
    mode: 'onChange',
  })
  const chosenAvatar = useWatch({ control, name: 'avatar' })?.[0]

  useEffect(() => {
    reset({ name: user?.name ?? '', email: user?.email ?? '' })
  }, [reset, user?.email, user?.name])

  return (
    <SettingsPanel title="Profile" description="Your name, email address and picture, as other people in your workspaces see them.">
      <Stack
        component="form"
        spacing={2}
        onSubmit={handleSubmit(async (values) => {
          setSaving(true)
          try {
            await updateCurrentUser({ name: values.name, email: values.email, avatar: values.avatar?.[0] ?? null })
            await refreshUser()
            notifySuccess('Profile saved.')
          } catch {
            // The API client shows the error.
          } finally {
            setSaving(false)
          }
        })}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Avatar src={avatarUrl} sx={{ width: 56, height: 56 }}>{user?.name?.[0]}</Avatar>
          <Stack spacing={0.5}>
            <Button component="label" variant="outlined" size="small">
              {user?.avatar ? 'Change picture' : 'Upload picture'}
              <input hidden type="file" accept="image/png,image/jpeg,image/gif" {...register('avatar')} />
            </Button>
            <Typography variant="caption" color="text.secondary">
              {chosenAvatar ? `${chosenAvatar.name} — save to upload` : 'Square images work best. JPG, PNG or GIF.'}
            </Typography>
          </Stack>
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            label="Name"
            fullWidth
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
            {...register('name', { required: 'Name is required' })}
          />
          <TextField
            label="Email"
            fullWidth
            error={Boolean(errors.email)}
            helperText={errors.email?.message ?? (user && !user.is_verified ? 'Not verified yet — check your inbox.' : undefined)}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /\S+@\S+\.\S+/, message: 'Enter a valid email address' },
            })}
          />
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
          <Button type="submit" variant="contained" disabled={!isValid || !(isDirty || chosenAvatar) || saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </Button>
        </Stack>
      </Stack>
    </SettingsPanel>
  )
}

export function ProfileSettings() {
  return (
    <Stack spacing={2.5}>
      <ProfilePanel />
      <TimezonePanel />
    </Stack>
  )
}
