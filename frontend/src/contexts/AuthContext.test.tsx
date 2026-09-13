import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AuthProvider, useAuthContext } from './AuthContext'
import { refreshToken, getMe } from '../api/auth'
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

const ADA: User = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'ada@example.com',
  role: 'client',
  first_name: 'Ada',
  last_name: 'Lovelace',
  phone: '+39 111',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

const OTHER: User = {
  id: '00000000-0000-0000-0000-000000000002',
  email: 'grace@example.com',
  role: 'client',
  first_name: 'Grace',
  last_name: 'Hopper',
  phone: '+39 222',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

function TestConsumer({ next }: { next: User }) {
  const { user, isLoading, updateUser } = useAuthContext()
  if (isLoading) return <div>loading</div>
  return (
    <div>
      <span>{user ? `user:${user.email}:${user.first_name}` : 'no-user'}</span>
      <button type="button" onClick={() => updateUser(next)}>save profile</button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(refreshToken).mockResolvedValue(null)
  })

  it('renders children and shows no-user when refresh returns null', async () => {
    render(
      <AuthProvider>
        <TestConsumer next={ADA} />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    expect(screen.getByText('no-user')).toBeTruthy()
  })

  it('updateUser replaces the signed-in user, so a saved profile shows at once', async () => {
    vi.mocked(refreshToken).mockResolvedValueOnce('token')
    vi.mocked(getMe).mockResolvedValueOnce(ADA)
    const updated: User = { ...ADA, first_name: 'Adele' }
    render(
      <AuthProvider>
        <TestConsumer next={updated} />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    await screen.findByText('user:ada@example.com:Ada')
    fireEvent.click(screen.getByRole('button', { name: 'save profile' }))
    expect(screen.getByText('user:ada@example.com:Adele')).toBeTruthy()
  })

  it('updateUser ignores a user whose id differs from the one signed in', async () => {
    vi.mocked(refreshToken).mockResolvedValueOnce('token')
    vi.mocked(getMe).mockResolvedValueOnce(ADA)
    render(
      <AuthProvider>
        <TestConsumer next={OTHER} />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    await screen.findByText('user:ada@example.com:Ada')
    fireEvent.click(screen.getByRole('button', { name: 'save profile' }))
    expect(screen.getByText('user:ada@example.com:Ada')).toBeTruthy()
  })

  it('updateUser is ignored when nobody is signed in', async () => {
    vi.mocked(refreshToken).mockResolvedValueOnce(null)
    render(
      <AuthProvider>
        <TestConsumer next={ADA} />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull())
    await screen.findByText('no-user')
    fireEvent.click(screen.getByRole('button', { name: 'save profile' }))
    expect(screen.getByText('no-user')).toBeTruthy()
  })
})
