import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category, User } from '../../types'
import { settle } from '../../test-utils'
import { SiteHeader } from './SiteHeader'

const CATEGORIES = vi.hoisted((): Category[] => [
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
  { id: 'c3', name: 'Archive', slug: 'archive', sort_order: 0, show_in_navbar: false },
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
])
const mockLogout = vi.hoisted(() => vi.fn())
const mockConfirm = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null; logout: () => Promise<void> } = { user: null, logout: mockLogout }
  return state
})

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => mockConfirm }))
vi.mock('../../api/categories', () => ({ getCategories: vi.fn().mockResolvedValue(CATEGORIES) }))

function makeUser(role: User['role']): User {
  return {
    id: 'u1', email: 'ada@example.com', role, first_name: 'Ada', last_name: 'Lovelace',
    phone: '', is_active: true, created_at: '',
  }
}

async function renderHeader(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteHeader />
    </MemoryRouter>,
  )
  await settle()
}

beforeEach(() => {
  auth.user = null
  mockLogout.mockReset()
  mockConfirm.mockReset()
})

describe('SiteHeader', () => {
  it('links All and the navigation categories, in order', async () => {
    await renderHeader()
    const links = within(screen.getByRole('navigation', { name: 'Shop' })).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['All', 'Women', 'Men'])
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/', '/shop?category=women', '/shop?category=men'])
  })

  it('names the desktop navigation "Shop" and the mobile navigation "Main"', async () => {
    await renderHeader()
    expect(screen.getByRole('navigation', { name: 'Shop' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    expect(within(menu).getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    await waitFor(() => expect(menu).toHaveFocus())
  })

  it('links the logo to the home page', async () => {
    await renderHeader()
    expect(screen.getByRole('link', { name: 'The Alienz' })).toHaveAttribute('href', '/')
  })

  it('shows Login and Wishlist to guests', async () => {
    await renderHeader()
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/auth/login')
    expect(screen.getByRole('link', { name: 'Wishlist' })).toHaveAttribute('href', '/account/wishlist')
    expect(screen.queryByRole('link', { name: 'Account' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument()
  })

  it('shows Account and Logout to signed-in clients, without Admin', async () => {
    auth.user = makeUser('client')
    await renderHeader()
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/account')
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
  })

  it.each(['admin', 'owner'] as const)('shows the Admin link to %s users', async (role) => {
    auth.user = makeUser(role)
    await renderHeader()
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
  })

  it('asks for confirmation before logging out', async () => {
    auth.user = makeUser('client')
    mockConfirm.mockResolvedValue(true)
    await renderHeader()
    await userEvent.click(screen.getByRole('button', { name: 'Logout' }))
    await waitFor(() => expect(mockLogout).toHaveBeenCalledOnce())
    expect(mockConfirm).toHaveBeenCalledWith('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' })
  })

  it('marks the current category as active', async () => {
    await renderHeader('/shop?category=women')
    expect(screen.getByRole('link', { name: 'Women' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Men' })).not.toHaveAttribute('aria-current')
  })

  it.each([
    ['/', 'All'], ['/?page=2', 'All'], ['/shop', 'All'], ['/shop?category=men', 'Men'],
    ['/shop?search=hoodie', undefined], ['/contact', undefined],
  ])('at %s marks %s as current', async (path, current) => {
    await renderHeader(path)
    const links = within(screen.getByRole('navigation', { name: 'Shop' })).getAllByRole('link')
    expect(links.filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.textContent)).toEqual(current ? [current] : [])
  })

  it('moves focus into the mobile menu and back to the toggle on Esc', async () => {
    await renderHeader()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    await waitFor(() => expect(menu).toHaveFocus())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus()
  })

  it('opens the mobile menu with every link and closes it on navigation', async () => {
    auth.user = makeUser('client')
    await renderHeader()
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    expect(within(menu).getAllByRole('link').map((l) => l.textContent)).toEqual(['All', 'Women', 'Men', 'Account', 'Wishlist'])
    expect(within(menu).getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('link', { name: 'Women' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
