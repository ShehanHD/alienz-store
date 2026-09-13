import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { settle } from '../../test-utils'
import type { Address, User } from '../../types'
import { ProfilePage } from './ProfilePage'

const mockGetAddress = vi.hoisted(() => vi.fn())
const mockUpsertAddress = vi.hoisted(() => vi.fn())
const mockUpdateProfile = vi.hoisted(() => vi.fn())
const mockChangePassword = vi.hoisted(() => vi.fn())
const mockUpdateUser = vi.hoisted(() => vi.fn())

vi.mock('../../api/account', () => ({
  getAddress: mockGetAddress,
  upsertAddress: mockUpsertAddress,
  updateProfile: mockUpdateProfile,
  changePassword: mockChangePassword,
}))

const USER: User = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'ada@example.com',
  role: 'client',
  first_name: 'Ada',
  last_name: 'Lovelace',
  phone: '+39 111',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: USER, updateUser: mockUpdateUser }),
}))

const ADDRESS: Address = {
  id: '00000000-0000-0000-0000-000000000002',
  street: '1 Via Roma',
  city: 'Milan',
  country: 'Italy',
  postal_code: '20121',
  is_default: true,
}

async function renderPage() {
  const user = userEvent.setup()
  render(
    <ToastProvider>
      <ProfilePage />
    </ToastProvider>,
  )
  await settle()
  return { user }
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockGetAddress.mockResolvedValue(null)
  })

  it('loads the saved address into the form', async () => {
    mockGetAddress.mockResolvedValue(ADDRESS)
    await renderPage()
    expect(screen.getByLabelText(/^Street/)).toHaveValue('1 Via Roma')
    expect(screen.getByLabelText(/^City/)).toHaveValue('Milan')
    expect(screen.getByLabelText(/^Country/)).toHaveValue('Italy')
    expect(screen.getByLabelText(/^Postal Code/)).toHaveValue('20121')
  })

  it('shows an alert when the address cannot be loaded', async () => {
    mockGetAddress.mockRejectedValue(new Error('offline'))
    await renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load your address. Please try again.')
  })

  it('saves the details, updates the signed-in user and confirms with a toast', async () => {
    const saved: User = { ...USER, first_name: 'Adele' }
    mockUpdateProfile.mockResolvedValue(saved)
    const { user } = await renderPage()
    await user.clear(screen.getByLabelText(/^First Name/))
    await user.type(screen.getByLabelText(/^First Name/), 'Adele')
    await user.click(screen.getByRole('button', { name: 'Save Details' }))
    expect(await screen.findByText('Profile updated.')).toBeInTheDocument()
    expect(mockUpdateProfile).toHaveBeenCalledWith({ first_name: 'Adele', last_name: 'Lovelace', phone: '+39 111' })
    expect(mockUpdateUser).toHaveBeenCalledWith(saved)
  })

  it('shows an alert when the details cannot be saved', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('offline'))
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Save Details' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to update profile. Please try again.')
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it('saves the address and confirms with a toast', async () => {
    mockUpsertAddress.mockResolvedValue(ADDRESS)
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Street/), '1 Via Roma')
    await user.type(screen.getByLabelText(/^City/), 'Milan')
    await user.type(screen.getByLabelText(/^Country/), 'Italy')
    await user.type(screen.getByLabelText(/^Postal Code/), '20121')
    await user.click(screen.getByRole('button', { name: 'Save Address' }))
    expect(await screen.findByText('Address saved.')).toBeInTheDocument()
    expect(mockUpsertAddress).toHaveBeenCalledWith({
      street: '1 Via Roma', city: 'Milan', country: 'Italy', postal_code: '20121', is_default: false,
    })
  })

  it('rejects a new password shorter than 8 characters', async () => {
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'oldpass123')
    await user.type(screen.getByLabelText(/^New Password/), 'short')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'short')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(screen.getByRole('alert')).toHaveTextContent('New password must be at least 8 characters.')
    expect(mockChangePassword).not.toHaveBeenCalled()
  })

  it('rejects a new password that does not match its confirmation', async () => {
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'oldpass123')
    await user.type(screen.getByLabelText(/^New Password/), 'newpass123')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'newpass124')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(mockChangePassword).not.toHaveBeenCalled()
  })

  it('changes the password, clears the fields and confirms with a toast', async () => {
    mockChangePassword.mockResolvedValue(undefined)
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'oldpass123')
    await user.type(screen.getByLabelText(/^New Password/), 'newpass123')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'newpass123')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(await screen.findByText('Password changed.')).toBeInTheDocument()
    expect(mockChangePassword).toHaveBeenCalledWith({ current_password: 'oldpass123', new_password: 'newpass123' })
    expect(screen.getByLabelText(/^Current Password/)).toHaveValue('')
    expect(screen.getByLabelText(/^New Password/)).toHaveValue('')
    expect(screen.getByLabelText(/^Confirm New Password/)).toHaveValue('')
  })

  it('shows an alert when the password change fails', async () => {
    mockChangePassword.mockRejectedValue(new Error('wrong password'))
    const { user } = await renderPage()
    await user.type(screen.getByLabelText(/^Current Password/), 'wrongpass')
    await user.type(screen.getByLabelText(/^New Password/), 'newpass123')
    await user.type(screen.getByLabelText(/^Confirm New Password/), 'newpass123')
    await user.click(screen.getByRole('button', { name: 'Change Password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to change password. Please check your current password.')
  })
})
