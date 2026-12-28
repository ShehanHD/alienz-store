import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cover } from '../../types'
import { makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { HomePage } from './HomePage'

const mockGetProducts = vi.hoisted(() => vi.fn())
const mockGetCovers = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({
  getProducts: mockGetProducts,
  getProductFilters: vi.fn().mockResolvedValue({ colors: [], sizes: [] }),
}))
vi.mock('../../api/covers', () => ({ getCovers: mockGetCovers }))
vi.mock('../../api/categories', () => ({ getCategories: vi.fn().mockResolvedValue([]) }))
vi.mock('../../api/collaborators', () => ({ getCollaborators: vi.fn().mockResolvedValue([]) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

const COVER: Cover = {
  id: 'c1', image_url: 'https://cdn.test/c1.webp', headline: 'New Season', link_path: '/shop', display_order: 0, created_at: '',
}
const STATEMENT = 'Designed for those who move differently.'
const scrollTo = vi.fn()
const scrollIntoView = vi.fn()

async function renderHome(path = '/') {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <HomePage />
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
}

beforeEach(() => {
  scrollTo.mockReset()
  vi.stubGlobal('scrollTo', scrollTo)
  scrollIntoView.mockReset()
  // jsdom has no scrollIntoView.
  Element.prototype.scrollIntoView = scrollIntoView
  mockGetCovers.mockReset().mockResolvedValue([COVER])
  mockGetProducts.mockReset().mockImplementation(({ page = 1 }: { page?: number } = {}) =>
    Promise.resolve({ items: makeProducts(12), total: 24, page, page_size: 12 }),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomePage', () => {
  it('shows the cover, then the whole catalog, then the brand statement', async () => {
    await renderHome()
    const cover = screen.getByRole('link', { name: 'New Season' })
    const heading = screen.getByRole('heading', { level: 1, name: 'The Collection' })
    const statement = screen.getByText(STATEMENT)
    expect(cover.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(heading.compareDocumentPosition(statement)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12)
    expect(screen.getByText('24 pieces')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it.each(['/?page=2', '/?size=S'])('keeps the cover and brand sections at %s', async (path) => {
    await renderHome(path)
    expect(screen.getByRole('link', { name: 'New Season' })).toBeInTheDocument()
    expect(screen.getByText(STATEMENT)).toBeInTheDocument()
  })

  it('goes to the products on another page, and back to the cover on the first', async () => {
    await renderHome()
    await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    await settle()
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollTo).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Page 1' }))
    await settle()
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('still shows the catalog when there is no cover to show', async () => {
    mockGetCovers.mockRejectedValue(new Error('offline'))
    await renderHome()
    expect(screen.queryByRole('region', { name: 'Highlights' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12)
  })
})
