import { Box, Button, Stack, TextField } from '@mui/material'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { FormCard } from '@/components/FormCard'
import { notifySuccess } from '@/services/toastService'
import { changeCurrentUserPassword } from '@/services/userSettingsService'

type PasswordValues = Parameters<typeof changeCurrentUserPassword>[0]

export function ReplaceTemporaryPasswordPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<PasswordValues>()

  const replacePassword = async (values: PasswordValues) => {
    try {
      await changeCurrentUserPassword(values)
      await logout({ skipRequest: true })
      notifySuccess('Password changed. Sign in with your new password.')
      navigate('/login?returnUrl=%2Fworkspaces', { replace: true })
    } catch {
      // The API client shows the error. Let the user try again.
    }
  }

  return (
    <Box sx={{ minHeight: 'calc(100vh - 160px)', display: 'grid', placeItems: 'center', py: 6 }}>
      <FormCard title="Choose a new password" description="Replace your temporary password to access Get It Done.">
        <Stack component="form" spacing={2.5} onSubmit={handleSubmit(replacePassword)}>
          <TextField
            label="Temporary password"
            type="password"
            autoComplete="current-password"
            error={Boolean(errors.current_password)}
            helperText={errors.current_password?.message}
            {...register('current_password', { required: 'Enter your temporary password.' })}
          />
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            error={Boolean(errors.new_password)}
            helperText={errors.new_password?.message}
            {...register('new_password', {
              required: 'Enter a new password.',
              minLength: { value: 7, message: 'Use at least 7 characters.' },
              validate: (value, fields) => value !== fields.current_password || 'Choose a different password.',
            })}
          />
          <TextField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={Boolean(errors.new_password_repeat)}
            helperText={errors.new_password_repeat?.message}
            {...register('new_password_repeat', {
              required: 'Confirm your new password.',
              validate: (value, fields) => value === fields.new_password || 'The passwords must match.',
            })}
          />
          <Button type="submit" variant="contained" disabled={isSubmitting}>Change password</Button>
          <Button component={RouterLink} to="/user/logout" disabled={isSubmitting}>Sign out</Button>
        </Stack>
      </FormCard>
    </Box>
  )
}
