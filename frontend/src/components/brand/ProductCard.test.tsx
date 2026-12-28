import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@shehandon/vcs-ui'
import { describe, expect, it, vi } from 'vitest'
import { makeImage, makeProduct } from '../../test-fixtures'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../contexts/WishlistContext', () => ({
  useWishlist: () => ({ isWishlisted: () => false, toggle: vi.fn() }),
}))

function renderCard(ui: ReactElement) {
  return render(
    <ToastProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </ToastProvider>,
  )
}

describe('ProductCard', () => {
  it('links to the product page with its name and price', () => {
    renderCard(<ProductCard product={makeProduct({ price: 49.99 })} />)
    expect(screen.getByRole('link', { name: /Blue Dress/ })).toHaveAttribute('href', '/shop/blue-dress')
    expect(screen.getByRole('heading', { level: 3, name: 'Blue Dress' })).toBeInTheDocument()
    expect(screen.getByText('€49.99')).toBeInTheDocument()
  })

  it('renders the name exactly as received', () => {
    renderCard(<ProductCard product={makeProduct({ name: 'robe noire ( Price, Size, Materiel)' })} />)
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^robe noire \( Price, Size, Materiel\)$/)
  })

  it('shows the primary thumbnail first and the second image for the hover swap', () => {
    const images = [
      makeImage({ id: 'a', thumbnail_url: 'a-thumb.webp', sort_order: 1 }),
      makeImage({ id: 'b', thumbnail_url: 'b-thumb.webp', sort_order: 0, is_primary: true }),
    ]
    const { container } = renderCard(<ProductCard product={makeProduct({ images })} />)
    expect([...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual(['b-thumb.webp', 'a-thumb.webp'])
  })

  it('shows a placeholder when the product has no images', () => {
    const { container } = renderCard(<ProductCard product={makeProduct()} />)
    expect(container.querySelector('img')).toBeNull()
  })

  it('labels featured products only', () => {
    const { unmount } = renderCard(<ProductCard product={makeProduct({ is_featured: true })} />)
    expect(screen.getByText('Featured')).toBeInTheDocument()
    unmount()
    renderCard(<ProductCard product={makeProduct()} />)
    expect(screen.queryByText('Featured')).not.toBeInTheDocument()
  })

  it('shows the wishlist heart unless it is turned off', () => {
    const { unmount } = renderCard(<ProductCard product={makeProduct()} />)
    expect(screen.getByRole('button', { name: 'Save Blue Dress to wishlist' })).toBeInTheDocument()
    unmount()
    renderCard(<ProductCard product={makeProduct()} showWishlist={false} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('ProductCardSkeleton', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<ProductCardSkeleton />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})
