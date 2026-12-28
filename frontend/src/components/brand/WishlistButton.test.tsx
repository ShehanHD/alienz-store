import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../../types'
import { WishlistButton } from './WishlistButton'

const mockToggle = vi.hoisted(() => vi.fn())
const saved = vi.hoisted(() => new Set<string>())
const auth = vi.hoisted(() => {
  const state: { user: User | null } = { user: null }
  return state
})

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: (id: string) => saved.has(id), toggle: mockToggle }),
}))

const USER: User = {
  id: 'u1', email: 'ada@example.com', role: 'client', first_name: 'Ada', last_name: 'Lovelace',
  phone: '', is_active: true, created_at: '',
}

function renderButton(appearance?: 'icon' | 'labelled') {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/shop']}>
        <Routes>
          <Route path="/shop" element={<WishlistButton productId="p1" productName="Blue Dress" appearance={appearance} />} />
          <Route path="/auth/login" element={<p>login page</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

beforeEach(() => {
  auth.user = null
  saved.clear()
  mockToggle.mockReset()
})

describe('WishlistButton', () => {
  it('shows a saved product as pressed', () => {
    auth.user = USER
    saved.add('p1')
    renderButton()
    expect(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggles the product for a signed-in user', async () => {
    auth.user = USER
    mockToggle.mockResolvedValue(undefined)
    renderButton()
    const button = screen.getByRole('button', { name: 'Save Blue Dress to wishlist' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(mockToggle).toHaveBeenCalledWith('p1')
  })

  it('sends guests to the login page', async () => {
    renderButton()
    await userEvent.click(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' }))
    expect(screen.getByText('login page')).toBeInTheDocument()
    expect(mockToggle).not.toHaveBeenCalled()
  })

  it('shows a toast when the update fails', async () => {
    auth.user = USER
    mockToggle.mockRejectedValue(new Error('offline'))
    renderButton()
    await userEvent.click(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' }))
    expect(await screen.findByText('Could not update your wishlist')).toBeInTheDocument()
  })

  it('is named by its visible text in the labelled appearance', () => {
    auth.user = USER
    renderButton('labelled')
    expect(screen.getByRole('button', { name: 'Save to wishlist' })).toHaveAttribute('aria-pressed', 'false')
  })
})
