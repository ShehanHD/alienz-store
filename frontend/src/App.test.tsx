import { render, screen } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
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
vi.mock('./api/traffic', () => ({ recordPageView: vi.fn().mockResolvedValue(undefined) }))
vi.mock('./api/covers', () => ({ getCovers: vi.fn().mockResolvedValue([]) }))
vi.mock('./api/collaborators', () => ({ getCollaborators: vi.fn().mockResolvedValue([]) }))

afterEach(() => {
  window.history.pushState({}, '', '/')
})

describe('App', () => {
  it('shows the not-found page for unknown paths', async () => {
    window.history.pushState({}, '', '/no-such-page')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'This page has moved on' })).toBeInTheDocument()
    await settle()
  })

  it('renders the home page', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'The Collection' })).toBeInTheDocument()
    await settle()
  })

  it('asks a guest to sign in before an unknown account page', async () => {
    window.history.pushState({}, '', '/account/nope')
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign In' })).toBeInTheDocument()
    await settle()
  })
})
