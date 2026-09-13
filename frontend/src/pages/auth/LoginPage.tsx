import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Stack } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { returnPathFrom } from '../../utils/returnPath'
import { AuthLayout } from './AuthLayout'
import styles from './AuthLayout.module.css'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login(email, password)
      // Back to where the guest was sent from (RequireAuth, the wishlist heart), else the account page.
      navigate(returnPathFrom(location.state), { replace: true })
    } catch {
      setError('Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Stack as="form" direction="column" gap="5" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <h1 className={styles.heading}>Sign In</h1>
          <p className={styles.subheading}>Welcome back — please enter your details.</p>
        </div>

        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          revealable
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <Link to="/auth/forgot-password" className={`${styles.inlineLink} ${styles.forgot}`}>
          Forgot password?
        </Link>

        {error && <p className={styles.error} role="alert">{error}</p>}

        <Button type="submit" loading={loading}>Sign In</Button>

        <p className={styles.foot}>
          Don&apos;t have an account? <Link to="/auth/register" className={styles.inlineLink}>Create one</Link>
        </p>
      </Stack>
    </AuthLayout>
  )
}
