import axios from 'axios'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Stack } from '@shehandon/vcs-ui'
import { confirmEmail, resendConfirmation } from '../../api/auth'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { AuthLayout } from './AuthLayout'
import { AuthMessage } from './AuthMessage'
import styles from './AuthLayout.module.css'

/**
 * loading / success / expired / invalid follow a `?token=` link from the email;
 * resend is Register's "Resend confirmation" link (`?resend=1&email=…`, no token).
 */
type State = 'loading' | 'success' | 'expired' | 'invalid' | 'resend'

const BRAND_SUBTITLE = 'Confirm your email to activate your account.'

function initialState(token: string, resend: boolean): State {
  if (token) return 'loading'
  return resend ? 'resend' : 'invalid'
}

export function ConfirmEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [state, setState] = useState<State>(() => initialState(token, searchParams.get('resend') === '1'))
  const [resendEmail, setResendEmail] = useState(searchParams.get('email') ?? '')
  const [resendSent, setResendSent] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendError, setResendError] = useState('')

  useEffect(() => {
    // Without a token there is nothing to confirm: the page starts in resend or invalid.
    if (!token) return
    confirmEmail(token)
      .then(() => setState('success'))
      .catch((err: unknown) => {
        const status = axios.isAxiosError(err) ? err.response?.status : undefined
        setState(status === 410 ? 'expired' : 'invalid')
      })
  }, [token])

  const handleResend = async (e: FormEvent) => {
    e.preventDefault()
    setResendError('')
    setResendLoading(true)
    try {
      await resendConfirmation(resendEmail)
      setResendSent(true)
    } catch {
      setResendError('Failed to send. Please try again.')
    } finally {
      setResendLoading(false)
    }
  }

  const resendForm = resendSent ? (
    <p className={styles.subheading} role="status">New link sent — check your inbox.</p>
  ) : (
    <Stack as="form" direction="column" gap="4" onSubmit={(e) => void handleResend(e)}>
      <Input
        label="Email"
        type="email"
        value={resendEmail}
        onChange={(e) => setResendEmail(e.target.value)}
        autoComplete="email"
        required
      />
      {resendError && <p className={styles.error} role="alert">{resendError}</p>}
      <Button type="submit" loading={resendLoading}>Resend</Button>
    </Stack>
  )

  return (
    <AuthLayout brandSubtitle={BRAND_SUBTITLE}>
      {state === 'loading' && (
        <div role="status">
          <AuthMessage title="Confirming your email…" />
        </div>
      )}
      {state === 'success' && (
        <AuthMessage title="Email confirmed" description="Your account is now active.">
          <ButtonLink to="/auth/login">Sign in</ButtonLink>
        </AuthMessage>
      )}
      {state === 'expired' && (
        <AuthMessage
          title="Link has expired"
          description="Your confirmation link is no longer valid. Enter your email to get a new one."
        >
          {resendForm}
        </AuthMessage>
      )}
      {state === 'resend' && (
        <AuthMessage
          title="Resend confirmation"
          description="Enter your email and we'll send you a new confirmation link."
        >
          {resendForm}
        </AuthMessage>
      )}
      {state === 'invalid' && (
        <AuthMessage title="Invalid link" description="This confirmation link is invalid or has already been used.">
          <ButtonLink to="/auth/login" variant="secondary">Go to sign in</ButtonLink>
        </AuthMessage>
      )}
    </AuthLayout>
  )
}
