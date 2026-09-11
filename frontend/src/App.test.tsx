import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'
import { settle } from './test-utils'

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
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}))

vi.mock('./api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue([]),
}))

vi.mock('./api/collaborators', () => ({
  getCollaborators: vi.fn().mockResolvedValue([]),
}))

describe('App', () => {
  it('renders the header and footer on the home route', async () => {
    render(<App />)
    expect(await screen.findAllByRole('img', { name: 'The Alienz' })).toHaveLength(2)
    await settle()
  })
})
