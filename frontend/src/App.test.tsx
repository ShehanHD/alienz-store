import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { settle } from './test-utils'
import App from './App'

vi.mock('./api/auth', () => ({
  refreshToken: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

vi.mock('./api/products', () => ({
  getProducts: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 4 }),
  getProduct: vi.fn(),
  getProductFilters: vi.fn().mockResolvedValue({ colors: [], sizes: [] }),
}))

vi.mock('./api/categories', () => ({ getCategories: vi.fn().mockResolvedValue([]) }))
vi.mock('./api/collaborators', () => ({ getCollaborators: vi.fn().mockResolvedValue([]) }))

describe('App', () => {
  it('renders the home page', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Quiet Luxury, Made to Move' })).toBeInTheDocument()
    await settle()
  })
})
