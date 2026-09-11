import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Product } from '../../types'
import { makeProduct, makeProducts } from '../../test-fixtures'
import { settle } from '../../test-utils'
import { ProductDetailPage } from './ProductDetailPage'

const mockProduct: Product = makeProduct({
  id: '1', name: 'Blue Dress', slug: 'blue-dress', description: 'Nice',
  price: 49.99, category_id: 'c1', category_ids: ['c1'],
  category: { id: 'c1', name: 'Dresses', slug: 'dresses', sort_order: 1, show_in_navbar: true },
  sizes: ['S', 'M'], colors: ['Blue'],
  models: ['Regular'], fits: ['Slim'], materials: ['Cotton', 'Linen'],
  accessory_styles: ['Casual'],
})

const mockGetProduct = vi.hoisted(() => vi.fn())
const mockGetProducts = vi.hoisted(() => vi.fn())

vi.mock('../../api/products', () => ({
  getProduct: mockGetProduct,
  getProductFilters: vi.fn().mockResolvedValue({ colors: [{ name: 'Blue', hex: '#1d3a8a' }], sizes: [] }),
  getProducts: mockGetProducts,
}))
vi.mock('../../api/enquiries', () => ({ submitEnquiry: vi.fn() }))
vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn().mockReturnValue({ user: null }),
}))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

async function renderAt(path: string) {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/shop/:slug" element={<ProductDetailPage />} />
          <Route path="/shop" element={<p>shop page</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
}

const attributeGroup = (name: string) => screen.getByRole('group', { name, hidden: true })

beforeEach(() => {
  mockGetProduct.mockReset()
  mockGetProduct.mockResolvedValue(mockProduct)
  mockGetProducts.mockReset()
  mockGetProducts.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 5 })
})

it('shows product name and price', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('heading', { level: 1, name: 'Blue Dress' })).toBeInTheDocument()
  expect(screen.getByText('€49.99')).toBeInTheDocument()
})

it('heads the product information with a level-2 heading', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('heading', { level: 2, name: 'Product details' })).toBeInTheDocument()
})

it('shows not found message when product fetch fails', async () => {
  mockGetProduct.mockRejectedValueOnce(new Error('Not found'))
  await renderAt('/shop/missing')
  expect(screen.getByText(/product not found/i)).toBeInTheDocument()
})

it('shows category chip', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Category')).getByText('Dresses')).toBeInTheDocument()
})

it('shows materials chips', async () => {
  await renderAt('/shop/blue-dress')
  const group = attributeGroup('Materials')
  expect(within(group).getByText('Cotton')).toBeInTheDocument()
  expect(within(group).getByText('Linen')).toBeInTheDocument()
})

it('shows fits chips', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Fits')).getByText('Slim')).toBeInTheDocument()
})

it('shows models chips', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Models')).getByText('Regular')).toBeInTheDocument()
})

it('shows accessory_styles chips', async () => {
  await renderAt('/shop/blue-dress')
  expect(within(attributeGroup('Style')).getByText('Casual')).toBeInTheDocument()
})

it('does not render empty attribute groups', async () => {
  mockGetProduct.mockResolvedValueOnce(
    makeProduct({ ...mockProduct, category: undefined, materials: [], fits: [], models: [], accessory_styles: [] }),
  )
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('heading', { level: 1, name: 'Blue Dress' })).toBeInTheDocument()
  expect(screen.queryByText('Category')).not.toBeInTheDocument()
  expect(screen.queryByText('Materials')).not.toBeInTheDocument()
  expect(screen.queryByText('Fits')).not.toBeInTheDocument()
  expect(screen.queryByText('Models')).not.toBeInTheDocument()
  expect(screen.queryByText('Style')).not.toBeInTheDocument()
})

it('links the breadcrumb to the shop and the category', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  expect(screen.getByRole('link', { name: 'Dresses' })).toHaveAttribute('href', '/shop?category=dresses')
})

it('opens the enquiry drawer with the chosen size and colour', async () => {
  await renderAt('/shop/blue-dress')
  const user = userEvent.setup()
  await user.click(screen.getByRole('radio', { name: 'M' }))
  await user.click(screen.getByRole('button', { name: 'Blue' }))
  await user.click(screen.getByRole('button', { name: 'Enquire about this piece' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquire' })
  expect(within(drawer).getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true')
  expect(within(drawer).getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(drawer).toHaveFocus())
})

it('keeps the chosen colour on a second click', async () => {
  await renderAt('/shop/blue-dress')
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Blue' }))
  await user.click(screen.getByRole('button', { name: 'Blue' }))
  expect(screen.getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
})

it('shows up to four related pieces from the same category', async () => {
  mockGetProducts.mockResolvedValue({ items: [mockProduct, ...makeProducts(5)], total: 6, page: 1, page_size: 5 })
  await renderAt('/shop/blue-dress')
  expect(mockGetProducts).toHaveBeenCalledWith({ category: 'dresses', page_size: 5 })
  const list = screen.getByRole('list', { name: 'You may also like' })
  expect(within(list).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'Piece 1', 'Piece 2', 'Piece 3', 'Piece 4',
  ])
})

it('offers the wishlist button', async () => {
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('button', { name: 'Save to wishlist' })).toHaveAttribute('aria-pressed', 'false')
})

it('goes back to the shop when opened directly', async () => {
  await renderAt('/shop/blue-dress')
  await userEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.getByText('shop page')).toBeInTheDocument()
})

/** Stands in for browser Back/Forward: moves to another product while the page stays mounted. */
function AnotherPieceButton() {
  const navigate = useNavigate()
  return <button type="button" onClick={() => navigate('/shop/red-dress')}>Another piece</button>
}

it('closes the enquiry drawer when the page moves to another product', async () => {
  const redDress = makeProduct({ ...mockProduct, id: '2', name: 'Red Dress', slug: 'red-dress' })
  mockGetProduct.mockImplementation((slug: string) => Promise.resolve(slug === 'red-dress' ? redDress : mockProduct))
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/shop/blue-dress']}>
        <Routes>
          <Route path="/shop/:slug" element={<ProductDetailPage />} />
        </Routes>
        <AnotherPieceButton />
      </MemoryRouter>
    </ToastProvider>,
  )
  await settle()
  await userEvent.click(screen.getByRole('button', { name: 'Enquire about this piece' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquire' })
  await waitFor(() => expect(drawer).toHaveFocus())

  // fireEvent: the button sits behind the modal drawer, as the browser's own Back button would.
  fireEvent.click(screen.getByRole('button', { name: 'Another piece' }))
  await settle()

  expect(screen.getByRole('heading', { level: 1, name: 'Red Dress' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('pre-selects the only size and colour and carries them into the enquiry', async () => {
  mockGetProduct.mockResolvedValueOnce(makeProduct({ ...mockProduct, sizes: ['One Size'], colors: ['Blue'] }))
  await renderAt('/shop/blue-dress')
  expect(screen.getByRole('radio', { name: 'One Size' })).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')

  await userEvent.click(screen.getByRole('button', { name: 'Enquire about this piece' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquire' })
  expect(within(drawer).getByRole('radio', { name: 'One Size' })).toHaveAttribute('aria-checked', 'true')
  expect(within(drawer).getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(drawer).toHaveFocus())
})
