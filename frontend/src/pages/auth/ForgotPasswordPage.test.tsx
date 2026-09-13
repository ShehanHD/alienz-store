import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ForgotPasswordPage } from './ForgotPasswordPage'

vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => undefined }))

function renderPage() {
  return render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  )
}

describe('ForgotPasswordPage', () => {
  it('asks the customer to contact the store', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Password Reset' })).toBeInTheDocument()
    expect(screen.getByText('Please contact the store to reset your password.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Contact the store' })).toHaveAttribute('href', '/contact')
  })

  it('links back to sign in', () => {
    renderPage()
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/auth/login')
  })
})
