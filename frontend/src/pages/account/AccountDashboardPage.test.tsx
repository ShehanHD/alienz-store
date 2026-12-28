import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AccountDashboardPage } from './AccountDashboardPage'

const auth = vi.hoisted(() => ({
  user: {
    id: 'u1', email: 'ada@example.com', role: 'client' as const, first_name: 'Ada', last_name: 'Lovelace',
    phone: '+39 111', is_active: true, created_at: '',
  },
}))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))

function renderPage() {
  return render(
    <MemoryRouter>
      <AccountDashboardPage />
    </MemoryRouter>,
  )
}

describe('AccountDashboardPage', () => {
  it('welcomes the customer by first name', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 2, name: 'Welcome back, Ada' })).toBeInTheDocument()
  })

  it('links to the enquiries, wishlist and profile pages', () => {
    renderPage()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Enquiries', 'Wishlist', 'Profile'])
    expect(screen.getByRole('link', { name: /^Enquiries/ })).toHaveAttribute('href', '/account/orders')
    expect(screen.getByRole('link', { name: /^Wishlist/ })).toHaveAttribute('href', '/account/wishlist')
    expect(screen.getByRole('link', { name: /^Profile/ })).toHaveAttribute('href', '/account/profile')
    expect(screen.getByText("Track the pieces you've asked about.")).toBeInTheDocument()
    expect(screen.getByText("Pieces you've saved for later.")).toBeInTheDocument()
    expect(screen.getByText('Your details, address and password.')).toBeInTheDocument()
  })
})
