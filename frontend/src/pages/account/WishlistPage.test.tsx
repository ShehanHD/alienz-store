import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { WishlistPage } from './WishlistPage'

const mockGetWishlist = vi.hoisted(() => vi.fn())
const mockRemoveFromWishlist = vi.hoisted(() => vi.fn())
const mockContextRemove = vi.hoisted(() => vi.fn())

vi.mock('../../api/wishlist', () => ({
  getWishlist: mockGetWishlist,
  removeFromWishlist: mockRemoveFromWishlist,
}))

vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn(), remove: mockContextRemove }),
}))

vi.mock('../../contexts/ConfirmContext', () => ({
  useConfirm: () => vi.fn().mockResolvedValue(true),
}))

// Mock ProductCard (and the skeleton ProductGrid shows while loading) to simplify testing
vi.mock('../../components/brand/ProductCard', () => ({
  ProductCard: ({ product }: { product: { name: string } }) => <div>{product.name}</div>,
  ProductCardSkeleton: () => <div aria-hidden="true" />,
}))

const mockProduct = {
  id: 'prod-1',
  name: 'Test Product',
  slug: 'test-product',
  description: 'A test product',
  price: 29.99,
  category_id: 'cat-1',
  sizes: ['S', 'M'],
  colors: ['red'],
  is_active: true,
  images: [],
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

const mockWishlistItem = {
  id: 'wish-1',
  user_id: 'user-1',
  product_id: 'prod-1',
  product: mockProduct,
  created_at: '2024-01-01T00:00:00Z',
}

describe('WishlistPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('shows empty wishlist message', async () => {
    mockGetWishlist.mockResolvedValue([])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText(/wishlist is empty/i)).toBeInTheDocument())
  })

  it('renders wishlist items', async () => {
    mockGetWishlist.mockResolvedValue([mockWishlistItem])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText('Test Product')).toBeInTheDocument())
  })

  it('removes the item through the wishlist context so the hearts stay in sync', async () => {
    mockContextRemove.mockResolvedValue(undefined)
    mockGetWishlist.mockResolvedValue([mockWishlistItem])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => screen.getByRole('button', { name: /remove/i }))
    fireEvent.click(screen.getByRole('button', { name: /remove/i }))
    await waitFor(() => expect(screen.queryByText('Test Product')).not.toBeInTheDocument())
    expect(mockContextRemove).toHaveBeenCalledWith('prod-1')
    expect(mockRemoveFromWishlist).not.toHaveBeenCalled()
  })

  it('shows error when getWishlist fails', async () => {
    mockGetWishlist.mockRejectedValue(new Error('Network error'))
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
  })

  it('shows skeleton cards while loading', () => {
    mockGetWishlist.mockReturnValue(new Promise(() => {}))
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    const list = screen.getByRole('list', { name: 'Your wishlist' })
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
  })

  it('invites a customer with an empty wishlist to explore the collection', async () => {
    mockGetWishlist.mockResolvedValue([])
    render(<MemoryRouter><WishlistPage /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/shop')
    expect(screen.getByText('Tap the heart on any piece to save it here.')).toBeInTheDocument()
  })
})
