import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import { LoginPage } from './LoginPage'

const mockLogin = vi.hoisted(() => vi.fn())
vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn().mockReturnValue({ login: mockLogin, user: null }),
}))
vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => undefined }))

async function signIn() {
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com')
  await userEvent.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'secret')
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
}

describe('LoginPage', () => {

it('calls login with email and password', async () => {
  mockLogin.mockResolvedValue(undefined)
  render(
    <MemoryRouter>
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>
  )
  await userEvent.type(screen.getByLabelText(/email/i), 'a@b.com')
  await userEvent.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'secret')
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
  expect(mockLogin).toHaveBeenCalledWith('a@b.com', 'secret')
})

it('shows error message when login fails', async () => {
  mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'))
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  )
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.com' } })
  fireEvent.change(screen.getByLabelText(/password/i, { selector: 'input' }), { target: { value: 'wrong' } })
  fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
  await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
})

it('returns to the page the guest came from', async () => {
  mockLogin.mockResolvedValue(undefined)
  render(
    <MemoryRouter
      initialEntries={[{ pathname: '/auth/login', state: { from: { pathname: '/shop/blue-dress', search: '', hash: '' } } }]}
    >
      <Routes>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/shop/blue-dress" element={<p>Blue Dress page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await signIn()
  expect(await screen.findByText('Blue Dress page')).toBeInTheDocument()
})

it('goes to the account page when there is nowhere to return to', async () => {
  mockLogin.mockResolvedValue(undefined)
  render(
    <MemoryRouter initialEntries={['/auth/login']}>
      <Routes>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/account" element={<p>Account page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  // "Remember me" is gone: it never did anything.
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  await signIn()
  expect(await screen.findByText('Account page')).toBeInTheDocument()
})

})
