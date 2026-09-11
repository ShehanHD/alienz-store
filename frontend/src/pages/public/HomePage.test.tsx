import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category, PaginatedResponse, Product } from '../../types'
import { makeImage, makeProduct, makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { HomePage } from './HomePage'

const mockGetProducts = vi.hoisted(() => vi.fn())
const mockGetCategories = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({ getProducts: mockGetProducts }))
vi.mock('../../api/categories', () => ({ getCategories: mockGetCategories }))
vi.mock('../../api/collaborators', () => ({ getCollaborators: vi.fn().mockResolvedValue([]) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

function page(items: Product[]): PaginatedResponse<Product> {
  return { items, total: items.length, page: 1, page_size: Math.max(items.length, 1) }
}

interface Catalogue {
  readonly featured?: Product[]
  readonly newest?: Product[]
  readonly byCategory?: Readonly<Record<string, Product[]>>
}

function mockCatalogue({ featured = [], newest = [], byCategory = {} }: Catalogue) {
  mockGetProducts.mockImplementation((filters: { featured?: boolean; category?: string } = {}) => {
    if (filters.featured) return Promise.resolve(page(featured))
    if (filters.category) return Promise.resolve(page(byCategory[filters.category] ?? []))
    return Promise.resolve(page(newest))
  })
}

function withImage(id: string, url: string): Product {
  return makeProduct({ id, slug: id, name: id, images: [makeImage({ id: `${id}-img`, url, is_primary: true })] })
}

const CATEGORIES: Category[] = [
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
  { id: 'c3', name: 'Archive', slug: 'archive', sort_order: 0, show_in_navbar: false },
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
]

async function renderHome() {
  const view = render(
    <ToastProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
  return view
}

beforeEach(() => {
  mockGetProducts.mockReset()
  mockGetCategories.mockReset()
  mockGetCategories.mockResolvedValue([])
})

describe('HomePage', () => {
  it('renders the hero copy and call to action', async () => {
    mockCatalogue({})
    await renderHome()
    expect(screen.getByText('New Season')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Luxury, Made to Move' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Shop the edit' })).toHaveAttribute('href', '/shop')
  })

  it('uses the first featured product for the hero image', async () => {
    mockCatalogue({
      featured: [withImage('f1', 'https://cdn.test/f1.webp')],
      newest: [withImage('n1', 'https://cdn.test/n1.webp')],
    })
    const { container } = await renderHome()
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/f1.webp')
  })

  it('falls back to the newest product and hides Featured when nothing is featured', async () => {
    mockCatalogue({ newest: [withImage('n1', 'https://cdn.test/n1.webp')] })
    const { container } = await renderHome()
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/n1.webp')
    expect(screen.queryByRole('heading', { name: 'Featured' })).not.toBeInTheDocument()
  })

  it('shows a tile per navigation category, in order, with its newest product image', async () => {
    mockGetCategories.mockResolvedValue(CATEGORIES)
    mockCatalogue({ byCategory: { women: [withImage('w1', 'https://cdn.test/w1.webp')], men: [] } })
    await renderHome()
    const section = screen.getByRole('region', { name: 'Shop by category' })
    const tiles = within(section).getAllByRole('link')
    expect(tiles.map((t) => t.textContent)).toEqual(['Women', 'Men'])
    expect(tiles.map((t) => t.getAttribute('href'))).toEqual(['/shop?category=women', '/shop?category=men'])
    expect(section.querySelectorAll('img')).toHaveLength(1)
    expect(section.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/w1.webp')
    expect(mockGetProducts).toHaveBeenCalledWith({ category: 'women', page_size: 1 })
    expect(mockGetProducts).toHaveBeenCalledWith({ category: 'men', page_size: 1 })
  })

  it('shows an odd number of featured pieces beside See more', async () => {
    mockCatalogue({ featured: makeProducts(4) })
    await renderHome()
    expect(mockGetProducts).toHaveBeenCalledWith({ featured: true, page_size: 7 })
    const list = screen.getByRole('list', { name: 'Featured pieces' })
    expect(within(list).getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(within(list).getByRole('link', { name: 'See more' })).toHaveAttribute('href', '/shop')
  })

  it('keeps the featured pieces when the newest-product request fails', async () => {
    mockGetProducts.mockImplementation((filters: { featured?: boolean } = {}) =>
      filters.featured ? Promise.resolve(page(makeProducts(3))) : Promise.reject(new Error('offline')),
    )
    await renderHome()
    const list = screen.getByRole('list', { name: 'Featured pieces' })
    expect(within(list).getAllByRole('heading', { level: 3 })).toHaveLength(3)
  })

  it('uses the newest product for the hero when the featured request fails', async () => {
    mockGetProducts.mockImplementation((filters: { featured?: boolean } = {}) =>
      filters.featured
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(page([withImage('n1', 'https://cdn.test/n1.webp')])),
    )
    const { container } = await renderHome()
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/n1.webp')
    expect(screen.queryByRole('heading', { name: 'Featured' })).not.toBeInTheDocument()
  })

  it('shows the brand statement', async () => {
    mockCatalogue({})
    await renderHome()
    expect(screen.getByText('Designed for those who move differently.')).toBeInTheDocument()
  })
})
