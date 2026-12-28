import type { ReactElement } from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { makeProducts } from '../../test-fixtures'
import type { Product } from '../../types'
import { ProductGrid } from './ProductGrid'

function renderGrid(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('ProductGrid', () => {
  it('shows every product', () => {
    renderGrid(<ProductGrid label="Products" products={makeProducts(4)} showWishlist={false} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })

  it('renders nothing without products', () => {
    const { container } = renderGrid(<ProductGrid label="Featured pieces" products={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('gives the list an explicit list role, loaded and loading (list-style: none drops it in Safari)', () => {
    const { unmount } = renderGrid(<ProductGrid label="Products" products={makeProducts(2)} showWishlist={false} />)
    expect(screen.getByRole('list', { name: 'Products' })).toHaveAttribute('role', 'list')
    unmount()
    renderGrid(<ProductGrid label="Products" products={[]} loading />)
    expect(screen.getByRole('list', { name: 'Products' })).toHaveAttribute('role', 'list')
  })

  it('shows skeletons while loading', () => {
    renderGrid(<ProductGrid label="Products" products={[]} loading skeletonCount={4} />)
    const list = screen.getByRole('list', { name: 'Products' })
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
  })

  it('renders an action after each card, but not for skeletons', () => {
    const renderAction = (product: Product) => <button type="button">Remove {product.name}</button>
    const { unmount } = renderGrid(
      <ProductGrid label="Saved" products={makeProducts(2)} showWishlist={false} renderAction={renderAction} />,
    )
    const items = within(screen.getByRole('list', { name: 'Saved' })).getAllByRole('listitem')
    expect(within(items[0]).getByRole('button', { name: 'Remove Piece 1' })).toBeInTheDocument()
    expect(within(items[1]).getByRole('button', { name: 'Remove Piece 2' })).toBeInTheDocument()
    unmount()

    renderGrid(<ProductGrid label="Saved" products={[]} loading skeletonCount={2} renderAction={renderAction} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
