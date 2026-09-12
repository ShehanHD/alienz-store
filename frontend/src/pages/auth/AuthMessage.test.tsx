import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthMessage } from './AuthMessage'

describe('AuthMessage', () => {
  it('shows the title as the page heading, then the description and the actions', () => {
    render(
      <AuthMessage title="Email confirmed" description="Your account is now active.">
        <button type="button">Sign in</button>
      </AuthMessage>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Email confirmed' })).toBeInTheDocument()
    expect(screen.getByText('Your account is now active.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('renders only the title when there is nothing else', () => {
    const { container } = render(<AuthMessage title="Confirming your email…" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Confirming your email…')
    expect(container.querySelectorAll('p')).toHaveLength(0)
  })
})
