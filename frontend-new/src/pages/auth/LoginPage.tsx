import { useState } from 'react'
import { apiErrorMessage } from '@/api/apiErrorMessage'
import { Alert, Box, Button, CircularProgress, IconButton, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material'
import { LockOutlined, MailOutlineRounded, VisibilityOffOutlined, VisibilityOutlined } from '@mui/icons-material'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { AuthLayout } from '@/components/auth/AuthLayout'

type LoginFormValues = {
  email: string
  password: string
  code: string
}

export function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false)
  const searchParams = new URLSearchParams(location.search)
  const returnUrl = searchParams.get('returnUrl') || '/'
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '', code: '' },
  })

  return (
    <AuthLayout
      title={requiresTwoFactor ? 'Two-factor authentication' : 'Welcome back'}
      documentTitle="Sign in"
      description={requiresTwoFactor ? 'Enter a code from your authenticator app or a saved recovery code.' : 'Sign in to pick up where you left off.'}
      footer={
        <Typography color="text.secondary" sx={{ textAlign: 'center' }}>
          New to Get It Done?{' '}
          <Link component={RouterLink} to="/user/register" underline="hover" sx={{ fontWeight: 600 }}>
            Create an account
          </Link>
        </Typography>
      }
    >
      <Stack
        component="form"
        noValidate
        spacing={2.5}
        onSubmit={handleSubmit(async (values) => {
          setErrorMessage(null)
          try {
            const result = await auth.login(values.email, values.password, requiresTwoFactor ? values.code : undefined)
            if (result === 'two-factor-required') {
              setRequiresTwoFactor(true)
              return
            }
            setValue('password', '')
            setValue('code', '')
            navigate(returnUrl, { replace: true })
          } catch (error) {
            setErrorMessage(apiErrorMessage(error, 'Couldn’t sign you in. Please try again.'))
          }
        })}
      >
        {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
        {requiresTwoFactor ? (
          <TextField
            label="Verification or recovery code"
            autoComplete="one-time-code"
            autoFocus
            fullWidth
            error={Boolean(errors.code)}
            helperText={errors.code?.message}
            {...register('code', { required: 'Enter a verification or recovery code' })}
          />
        ) : (
          <>
            <TextField
              label="Email"
              type="email"
              autoComplete="username"
              autoFocus
              fullWidth
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <MailOutlineRounded fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              {...register('email', { required: 'Email is required' })}
            />
            <Box>
              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                fullWidth
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlined fontSize="small" />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          edge="end"
                          size="small"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? <VisibilityOffOutlined fontSize="small" /> : <VisibilityOutlined fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                {...register('password', { required: 'Password is required' })}
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                <Link component={RouterLink} to="/user/forgot-password" underline="hover" variant="body2" sx={{ fontWeight: 600 }}>
                  Forgot password?
                </Link>
              </Box>
            </Box>
          </>
        )}
        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          sx={{ minHeight: 48, fontSize: 16 }}
        >
          {isSubmitting ? 'Signing in...' : requiresTwoFactor ? 'Verify and sign in' : 'Sign in'}
        </Button>
        {requiresTwoFactor && (
          <Button type="button" disabled={isSubmitting} onClick={() => {
            setRequiresTwoFactor(false)
            setValue('code', '')
            setValue('password', '')
            setErrorMessage(null)
          }}>Back to sign in</Button>
        )}
      </Stack>
    </AuthLayout>
  )
}
