import { useState } from 'react'
import { apiErrorMessage } from '@/api/apiErrorMessage'
import { Alert, Button, Link, Stack, TextField } from '@mui/material'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { FormActions } from '@/components/FormActions'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { requestPasswordReset } from '@/services/authService'

type ForgotPasswordFormValues = {
  email: string
}

export function ForgotPasswordPage() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    defaultValues: { email: '' },
  })

  return (
      <AuthLayout
        title="Forgot password"
        description="Enter your email address and we will send you a password reset link."
        footer={
          <FormActions>
            <Link component={RouterLink} to="/login" underline="hover">
              Back to sign in
            </Link>
          </FormActions>
        }
      >
        {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
        {successMessage ? <Alert severity="success">{successMessage}</Alert> : null}
        <Stack
          component="form"
          spacing={2.5}
          onSubmit={handleSubmit(async (values) => {
            setErrorMessage(null)
            setSuccessMessage(null)

            try {
              await requestPasswordReset(values.email)
              setSuccessMessage('If an account exists for that email, a reset link has been sent.')
            } catch (error) {
              setErrorMessage(apiErrorMessage(error, 'Couldn’t send the reset email. Please try again.'))
            }
          })}
        >
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            {...register('email', { required: 'Email is required' })}
          />
          <Button type="submit" variant="contained" size="large" sx={{ minHeight: 48 }} disabled={isSubmitting}>
            {isSubmitting ? 'Sending reset link...' : 'Send reset link'}
          </Button>
        </Stack>
      </AuthLayout>
  )
}
