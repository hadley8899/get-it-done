import { Box, Button, Chip, CircularProgress, Divider, Stack, TextField, Typography } from '@mui/material'
import { ComputerRounded, SmartphoneRounded } from '@mui/icons-material'
import { useCallback, useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { TwoFactorSettings } from '@/components/settings/TwoFactorSettings'
import { describeUserAgent } from '@/components/settings/describeUserAgent'
import { formatRelative } from '@/components/tasks/formatRelative'
import { notifySuccess } from '@/services/toastService'
import { changeCurrentUserPassword, fetchUserSessions, revokeOtherUserSessions, revokeUserSession } from '@/services/userSettingsService'
import type { UserSession } from '@/types/auth'

type PasswordFormValues = {
  current_password: string
  new_password: string
  new_password_repeat: string
}

function PasswordPanel() {
  const [saving, setSaving] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { isValid, errors },
  } = useForm<PasswordFormValues>({
    defaultValues: { current_password: '', new_password: '', new_password_repeat: '' },
    mode: 'onChange',
  })
  const newPassword = useWatch({ control, name: 'new_password' })

  return (
    <SettingsPanel title="Password" description="Use at least 7 characters. You stay signed in on this device.">
      <Stack
        component="form"
        spacing={2}
        onSubmit={handleSubmit(async (values) => {
          setSaving(true)
          try {
            await changeCurrentUserPassword(values)
            notifySuccess('Password changed.')
            reset()
          } catch {
            // The API client shows the error.
          } finally {
            setSaving(false)
          }
        })}
      >
        <TextField
          type="password"
          label="Current password"
          autoComplete="current-password"
          error={Boolean(errors.current_password)}
          helperText={errors.current_password?.message}
          sx={{ maxWidth: { md: 'calc(50% - 8px)' } }}
          {...register('current_password', { required: 'Enter your current password' })}
        />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            type="password"
            label="New password"
            autoComplete="new-password"
            fullWidth
            error={Boolean(errors.new_password)}
            helperText={errors.new_password?.message}
            {...register('new_password', {
              required: 'Enter a new password',
              minLength: { value: 7, message: 'Use at least 7 characters' },
            })}
          />
          <TextField
            type="password"
            label="Repeat new password"
            autoComplete="new-password"
            fullWidth
            error={Boolean(errors.new_password_repeat)}
            helperText={errors.new_password_repeat?.message}
            {...register('new_password_repeat', {
              required: 'Repeat the new password',
              validate: (value) => value === newPassword || 'Passwords do not match',
            })}
          />
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
          <Button type="submit" variant="contained" disabled={!isValid || saving}>
            {saving ? 'Saving…' : 'Change password'}
          </Button>
        </Stack>
      </Stack>
    </SettingsPanel>
  )
}

function SessionsPanel() {
  const [sessions, setSessions] = useState<UserSession[] | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmOthers, setConfirmOthers] = useState(false)
  const [revokingOthers, setRevokingOthers] = useState(false)

  const load = useCallback(async () => {
    try {
      setSessions(await fetchUserSessions())
    } catch {
      setSessions([])
    }
  }, [])

  useEffect(() => {
    let current = true
    void fetchUserSessions()
      .then((data) => current && setSessions(data))
      .catch(() => current && setSessions([]))
    return () => {
      current = false
    }
  }, [])

  const others = sessions?.filter((session) => !session.is_current) ?? []

  return (
    <SettingsPanel
      title="Where you're signed in"
      description="Each browser or device you've signed in from. Sign out of any you don't recognise or no longer use."
      action={
        others.length > 0 ? (
          <Button size="small" color="error" onClick={() => setConfirmOthers(true)} sx={{ whiteSpace: 'nowrap' }}>
            Sign out all others
          </Button>
        ) : null
      }
    >
      {sessions === null ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 3 }}><CircularProgress size={24} /></Box>
      ) : sessions.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No active sessions found.</Typography>
      ) : (
        <Stack divider={<Divider flexItem />}>
          {sessions.map((session) => {
            const device = describeUserAgent(session.name)
            return (
              <Stack key={session.id} direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 1.25 }}>
                {device.isMobile ? <SmartphoneRounded color="action" /> : <ComputerRounded color="action" />}
                <Stack sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap title={session.name}>{device.label}</Typography>
                    {session.is_current ? <Chip label="This device" size="small" color="success" sx={{ height: 20, fontSize: 11 }} /> : null}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Signed in {session.created_at ? formatRelative(session.created_at) : 'at an unknown time'}
                  </Typography>
                </Stack>
                {session.is_current ? null : (
                  <Button
                    size="small"
                    color="inherit"
                    disabled={busyId === session.id}
                    onClick={async () => {
                      setBusyId(session.id)
                      try {
                        await revokeUserSession(session.id)
                        setSessions((current) => current?.filter((entry) => entry.id !== session.id) ?? null)
                        notifySuccess(`Signed out ${device.label}.`)
                      } catch {
                        // The API client shows the error.
                      } finally {
                        setBusyId(null)
                      }
                    }}
                  >
                    Sign out
                  </Button>
                )}
              </Stack>
            )
          })}
        </Stack>
      )}
      <ConfirmDialog
        open={confirmOthers}
        title="Sign out everywhere else?"
        description={`This signs out ${others.length} other ${others.length === 1 ? 'session' : 'sessions'}. You stay signed in here.`}
        confirmLabel="Sign out others"
        confirmColor="error"
        isLoading={revokingOthers}
        onClose={() => !revokingOthers && setConfirmOthers(false)}
        onConfirm={async () => {
          setRevokingOthers(true)
          try {
            const revoked = await revokeOtherUserSessions()
            notifySuccess(`Signed out ${revoked} other ${revoked === 1 ? 'session' : 'sessions'}.`)
            setConfirmOthers(false)
            await load()
          } catch {
            // The API client shows the error.
          } finally {
            setRevokingOthers(false)
          }
        }}
      />
    </SettingsPanel>
  )
}

export function SecuritySettings() {
  const [sessionsVersion, setSessionsVersion] = useState(0)
  return (
    <Stack spacing={2.5}>
      <PasswordPanel />
      <TwoFactorSettings onSessionsChanged={() => setSessionsVersion((version) => version + 1)} />
      <SessionsPanel key={sessionsVersion} />
    </Stack>
  )
}
