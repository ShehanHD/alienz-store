// TODO: This is a stub page. Implement password reset flow (send reset email, handle token) when backend supports it.
import { Link } from 'react-router-dom'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { AuthLayout } from './AuthLayout'
import { AuthMessage } from './AuthMessage'
import styles from './AuthLayout.module.css'

export function ForgotPasswordPage() {
  return (
    <AuthLayout brandSubtitle="Reset your password to get back into your account.">
      <AuthMessage title="Password Reset" description="Please contact the store to reset your password.">
        <ButtonLink to="/contact" variant="secondary">Contact the store</ButtonLink>
        <p className={styles.foot}>
          Remembered it? <Link to="/auth/login" className={styles.inlineLink}>Back to sign in</Link>
        </p>
      </AuthMessage>
    </AuthLayout>
  )
}
