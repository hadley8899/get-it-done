import { Alert, Box, Button, Chip, CircularProgress, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { notifySuccess } from '@/services/toastService'
import { beginTwoFactorSetup, confirmTwoFactorSetup, disableTwoFactor, fetchTwoFactorStatus, regenerateRecoveryCodes } from '@/services/twoFactorService'
import type { TwoFactorCredentials, TwoFactorSetup } from '@/services/twoFactorService'

type Action = 'setup' | 'confirm' | 'disable' | 'regenerate'

export function TwoFactorSettings({ onSessionsChanged }: { onSessionsChanged: () => void }) {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [action, setAction] = useState<Action | null>(null)
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null)
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<TwoFactorCredentials>({
    defaultValues: { current_password: '', code: '' },
  })

  useEffect(() => {
    let active = true
    void fetchTwoFactorStatus().then((status) => active && setEnabled(status)).catch(() => active && setLoadFailed(true))
    return () => { active = false }
  }, [])

  const close = () => {
    setAction(null)
    setSetup(null)
    reset()
  }

  const submit = async (credentials: TwoFactorCredentials) => {
    try {
      if (action === 'setup') {
        setSetup(await beginTwoFactorSetup(credentials.current_password))
        setAction('confirm')
        reset({ current_password: credentials.current_password, code: '' })
        return
      }
      if (action === 'confirm') {
        setRecoveryCodes(await confirmTwoFactorSetup(credentials))
        setEnabled(true)
        onSessionsChanged()
        notifySuccess('Two-factor authentication enabled.')
      }
      if (action === 'disable') {
        await disableTwoFactor(credentials)
        setEnabled(false)
        setRecoveryCodes(null)
        onSessionsChanged()
        notifySuccess('Two-factor authentication disabled.')
      }
      if (action === 'regenerate') {
        setRecoveryCodes(await regenerateRecoveryCodes(credentials))
        notifySuccess('Recovery codes replaced.')
      }
      close()
    } catch {
      // The API client shows the error.
    }
  }

  return (
    <SettingsPanel title="Two-factor authentication" description="Add a verification code from an authenticator app when you sign in." action={enabled !== null ? <Chip size="small" color={enabled ? 'success' : 'default'} label={enabled ? 'Enabled' : 'Disabled'} /> : null}>
      <Stack spacing={2}>
        {loadFailed ? <Alert severity="error">Could not load two-factor settings. Refresh the page to try again.</Alert> : enabled === null ? <CircularProgress size={24} /> : null}
        {enabled !== null && !action && !recoveryCodes && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            {enabled ? <>
              <Button variant="outlined" onClick={() => setAction('regenerate')}>Replace recovery codes</Button>
              <Button color="error" onClick={() => setAction('disable')}>Disable two-factor authentication</Button>
            </> : <Button variant="contained" onClick={() => setAction('setup')}>Set up authenticator app</Button>}
          </Stack>
        )}
        {action && (
          <Stack component="form" spacing={2} onSubmit={handleSubmit(submit)}>
            {action === 'confirm' && setup && <>
              <Typography variant="body2">Scan this QR code with your authenticator app, or enter the setup key manually. Then enter a new six-digit code to confirm.</Typography>
              <Box component="img" src={setup.qr_code} alt="Authenticator setup QR code" sx={{ width: 200, height: 200, bgcolor: 'white', alignSelf: 'flex-start' }} />
              <TextField label="Setup key" value={setup.secret} slotProps={{ input: { readOnly: true } }} />
            </>}
            {action === 'disable' && <Alert severity="warning">Disabling two-factor authentication removes the extra sign-in check and invalidates your recovery codes.</Alert>}
            {action === 'regenerate' && <Alert severity="info">Replacing your recovery codes invalidates every previously saved code.</Alert>}
            <TextField label="Current password" type="password" autoComplete="current-password" error={Boolean(errors.current_password)} helperText={errors.current_password?.message} {...register('current_password', { required: 'Enter your current password' })} />
            {action !== 'setup' && (
              <TextField label={action === 'confirm' ? 'Authenticator code' : 'Verification or recovery code'} autoComplete="one-time-code" error={Boolean(errors.code)} helperText={errors.code?.message} {...register('code', { required: 'Enter your verification code', ...(action === 'confirm' ? { pattern: { value: /^\d{6}$/, message: 'Enter a six-digit code' } } : {}) })} />
            )}
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button disabled={isSubmitting} onClick={close}>Cancel</Button>
              <Button variant="contained" type="submit" color={action === 'disable' ? 'error' : 'primary'} disabled={isSubmitting}>
                {action === 'setup' ? 'Continue' : action === 'confirm' ? 'Enable' : action === 'disable' ? 'Disable' : 'Replace codes'}
              </Button>
            </Stack>
          </Stack>
        )}
        {recoveryCodes && <>
          <Alert severity="success">Save these eight recovery codes somewhere safe. Each can be used once if you lose access to your authenticator. They are only shown now.</Alert>
          <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
            {recoveryCodes.map((code) => <Typography key={code} component="code" variant="body2" sx={{ fontFamily: 'monospace', overflowWrap: 'anywhere', bgcolor: 'action.hover', p: 1 }}>{code}</Typography>)}
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={async () => {
              try {
                await navigator.clipboard.writeText(recoveryCodes.join('\n'))
                notifySuccess('Recovery codes copied.')
              } catch {
                // Codes remain visible and can be selected and copied manually.
              }
            }}>Copy codes</Button>
            <Button onClick={() => setRecoveryCodes(null)}>I've saved them</Button>
          </Stack>
        </>}
      </Stack>
    </SettingsPanel>
  )
}
