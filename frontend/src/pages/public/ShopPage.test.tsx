import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Category } from '../../types'
import { makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { ShopPage } from './ShopPage'

const CATEGORIES = vi.hoisted((): Category[] => [
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
])
const mockGetProducts = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({
  getProducts: mockGetProducts,
  getProductFilters: vi.fn().mockResolvedValue({ colors: [], sizes: [] }),
}))
vi.mock('../../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue(CATEGORIES),
}))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

const EMPTY_PAGE = { items: [], total: 0, page: 1, page_size: 12 }
const NO_FILTERS = { category: undefined, search: undefined, min_price: undefined, max_price: undefined, color: undefined, size: undefined }

async function renderShop(path = '/shop') {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <ShopPage />
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
}

beforeEach(() => {
  mockGetProducts.mockReset()
  mockGetProducts.mockResolvedValue(EMPTY_PAGE)
})

it('renders shop page with empty state', async () => {
  await renderShop()
  expect(screen.getByText('No pieces match')).toBeInTheDocument()
})

it('shows error message when products fail to load', async () => {
  mockGetProducts.mockRejectedValueOnce(new Error('Network error'))
  await renderShop()
  expect(screen.getByText(/failed to load products/i)).toBeInTheDocument()
})

it('requests products for the URL filters and page', async () => {
  await renderShop('/shop?category=women&min_price=100&color=Black&size=S,M&page=2')
  expect(mockGetProducts).toHaveBeenCalledWith({
    page: 2, page_size: 12, category: 'women', search: undefined, min_price: 100, max_price: undefined, color: 'Black', size: 'S,M',
  })
})

it('titles the page with the category and links back to the shop', async () => {
  await renderShop('/shop?category=women')
  expect(screen.getByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
})

it('shows the result count and the number of active filters', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(2), total: 2, page: 1, page_size: 12 })
  await renderShop('/shop?category=women&color=Black&size=S')
  expect(screen.getByText('2 pieces')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Filter (3)' })).toBeInTheDocument()
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Piece 1', 'Piece 2'])
})

it('heads the product list with a level-2 heading', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(2), total: 2, page: 1, page_size: 12 })
  await renderShop()
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Products'])
})

it('opens the filter drawer', async () => {
  await renderShop()
  await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
  expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
})

it('keeps the filters when changing page', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(12), total: 24, page: 1, page_size: 12 })
  await renderShop('/shop?category=women')
  await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 2, page_size: 12, category: 'women' })
})

it('clears the filters from the empty state', async () => {
  await renderShop('/shop?size=XL')
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 1, page_size: 12 })
})

it('redirects an out-of-range page to the last page and shows its products', async () => {
  mockGetProducts.mockImplementation(({ page }: { page: number }) =>
    page === 5
      ? Promise.resolve({ items: [], total: 15, page: 5, page_size: 12 })
      : Promise.resolve({ items: makeProducts(3), total: 15, page, page_size: 12 }),
  )
  await renderShop('/shop?page=5')
  await settle()
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'Piece 1', 'Piece 2', 'Piece 3',
  ])
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 2, page_size: 12 })
})

it('does not redirect on a response for a different page than the URL', async () => {
  mockGetProducts.mockResolvedValue({ items: [], total: 15, page: 1, page_size: 12 })
  await renderShop('/shop?page=5')
  await settle()
  expect(mockGetProducts).toHaveBeenCalledTimes(1)
  expect(mockGetProducts).toHaveBeenCalledWith({ ...NO_FILTERS, page: 5, page_size: 12 })
})

it('shows an unknown category slug as the last crumb and keeps the Shop title', async () => {
  await renderShop('/shop?category=no-such-category')
  expect(screen.getByRole('heading', { level: 1, name: 'Shop' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  expect(screen.getByText('no-such-category')).toBeInTheDocument()
})

it('hides the stale result count when a filter change fails', async () => {
  mockGetProducts.mockResolvedValueOnce({ items: makeProducts(2), total: 2, page: 1, page_size: 12 })
  await renderShop()
  expect(screen.getByText('2 pieces')).toBeInTheDocument()

  mockGetProducts.mockRejectedValueOnce(new Error('Network error'))
  await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
  await userEvent.click(screen.getByRole('radio', { name: 'Women' }))
  await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
  await settle()

  expect(screen.getByText(/failed to load products/i)).toBeInTheDocument()
  expect(screen.queryByText(/\d+ pieces?$/)).not.toBeInTheDocument()
})

it('keeps repeated filter keys when changing page', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(12), total: 24, page: 1, page_size: 12 })
  await renderShop('/shop?color=Black&color=Ivory')
  await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 2, page_size: 12, color: 'Black,Ivory' })
})

it('searches, keeps the search when paging, and does not count it as a filter', async () => {
  mockGetProducts.mockResolvedValue({ items: makeProducts(12), total: 24, page: 1, page_size: 12 })
  await renderShop('/shop?search=hoodie')
  expect(screen.getByRole('heading', { level: 1, name: 'Results for “hoodie”' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 2, page_size: 12, search: 'hoodie' })
})

it('offers the whole shop when a search finds nothing', async () => {
  await renderShop('/shop?search=zzz')
  await userEvent.click(screen.getByRole('button', { name: 'Show everything' }))
  await settle()
  expect(mockGetProducts).toHaveBeenLastCalledWith({ ...NO_FILTERS, page: 1, page_size: 12 })
})
