import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ConfirmEmailPage } from './ConfirmEmailPage'

function makeAxiosError(message: string, status: number): Error {
  return Object.assign(new Error(message), { isAxiosError: true, response: { status } })
}

const mockConfirmEmail = vi.hoisted(() => vi.fn())
const mockResendConfirmation = vi.hoisted(() => vi.fn())

vi.mock('../../api/auth', () => ({
  confirmEmail: mockConfirmEmail,
  resendConfirmation: mockResendConfirmation,
}))
vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => undefined }))

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/auth/confirm-email" element={<ConfirmEmailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function renderWithToken(token: string) {
  return renderAt(`/auth/confirm-email?token=${token}`)
}

describe('ConfirmEmailPage', () => {
  beforeEach(() => {
    mockConfirmEmail.mockReset()
    mockResendConfirmation.mockReset()
  })

  it('shows success message on valid token', async () => {
    mockConfirmEmail.mockResolvedValue({ detail: 'Email confirmed. You can now log in.' })
    renderWithToken('validtoken123')
    expect(screen.getByRole('status')).toHaveTextContent('Confirming your email…')
    await waitFor(() => expect(screen.getByText(/email confirmed/i)).toBeInTheDocument())
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows expired message on 410 response', async () => {
    const err = makeAxiosError('Gone', 410)
    mockConfirmEmail.mockRejectedValue(err)
    renderWithToken('expiredtoken')
    await waitFor(() => expect(screen.getByText(/link has expired/i)).toBeInTheDocument())
    expect(screen.getByRole('button', { name: /resend/i })).toBeInTheDocument()
  })

  it('shows invalid message on 400 response', async () => {
    const err = makeAxiosError('Bad Request', 400)
    mockConfirmEmail.mockRejectedValue(err)
    renderWithToken('badtoken')
    await waitFor(() => expect(screen.getByText(/invalid.*link/i)).toBeInTheDocument())
  })

  it('resend sends the confirmation and shows success', async () => {
    const err = makeAxiosError('Gone', 410)
    mockConfirmEmail.mockRejectedValue(err)
    mockResendConfirmation.mockResolvedValue({ detail: 'If that account exists...' })
    renderWithToken('expiredtoken')
    await waitFor(() => expect(screen.getByRole('button', { name: /resend/i })).toBeInTheDocument())
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'user@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /resend/i }))
    await waitFor(() => expect(mockResendConfirmation).toHaveBeenCalledWith('user@example.com'))
    await waitFor(() => expect(screen.getByText(/new link sent/i)).toBeInTheDocument())
  })

  it('shows error message when resend fails', async () => {
    const expiredErr = makeAxiosError('Gone', 410)
    mockConfirmEmail.mockRejectedValue(expiredErr)
    mockResendConfirmation.mockRejectedValue(new Error('Network error'))
    renderWithToken('expiredtoken')
    await waitFor(() => expect(screen.getByRole('button', { name: /resend/i })).toBeInTheDocument())
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'user@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /resend/i }))
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
  })

  it("shows the resend form for Register's link without confirming anything", () => {
    renderAt('/auth/confirm-email?resend=1&email=ada%40example.com')
    expect(screen.getByRole('heading', { level: 1, name: 'Resend confirmation' })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toHaveValue('ada@example.com')
    expect(mockConfirmEmail).not.toHaveBeenCalled()
  })

  it('sends a new link from the resend form', async () => {
    mockResendConfirmation.mockResolvedValue({ detail: 'If that account exists...' })
    renderAt('/auth/confirm-email?resend=1&email=ada%40example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Resend' }))
    expect(await screen.findByText('New link sent — check your inbox.')).toBeInTheDocument()
    expect(mockResendConfirmation).toHaveBeenCalledWith('ada@example.com')
  })

  it('shows the invalid link message without a token', () => {
    renderAt('/auth/confirm-email')
    expect(screen.getByRole('heading', { level: 1, name: 'Invalid link' })).toBeInTheDocument()
    expect(mockConfirmEmail).not.toHaveBeenCalled()
  })
})
