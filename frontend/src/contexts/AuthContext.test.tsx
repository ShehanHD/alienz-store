import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AuthProvider, useAuthContext } from './AuthContext'
import type { User } from '../types'

// Mock API modules
vi.mock('../api/auth', () => ({
  refreshToken: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
  forgotPassword: vi.fn(),
}))

vi.mock('../api/client', () => ({
  initApiClient: vi.fn().mockReturnValue({}),
  getApiClient: vi.fn().mockReturnValue({ post: vi.fn(), get: vi.fn() }),
}))

const SAVED: User = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'ada@example.com',
  role: 'client',
  first_name: 'Ada',
  last_name: 'Lovelace',
  phone: '+39 111',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

function TestConsumer() {
  const { user, isLoading, updateUser } = useAuthContext()
  if (isLoading) return <div>loading</div>
  return (
    <div>
      <span>{user ? `user:${user.email}` : 'no-user'}</span>
      <button type="button" onClick={() => updateUser(SAVED)}>save profile</button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders children and shows no-user when refresh returns null', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    expect(screen.getByText('no-user')).toBeTruthy()
  })

  it('updateUser replaces the signed-in user, so a saved profile shows at once', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'save profile' }))
    expect(screen.getByText('user:ada@example.com')).toBeTruthy()
  })
})
