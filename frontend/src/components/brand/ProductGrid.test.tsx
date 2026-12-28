import type { ReactElement } from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { makeProducts } from '../../test-fixtures'
import type { Product } from '../../types'
import { ProductGrid, productsBesideSeeMore } from './ProductGrid'

const SEE_MORE = { to: '/shop' }

function renderGrid(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('productsBesideSeeMore', () => {
  it('keeps odd counts, drops one from even counts and shows nothing for zero', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 12].map((n) => productsBesideSeeMore(n))).toEqual([0, 1, 1, 3, 3, 5, 5, 7, 7, 11])
  })

  it('never leaves the tile alone on a 2- or 4-column row', () => {
    for (let n = 1; n <= 24; n += 1) {
      const shown = productsBesideSeeMore(n)
      const tiles = shown + 1
      expect(shown).toBeGreaterThan(0)
      expect(tiles % 2).not.toBe(1)
      expect(tiles % 4).not.toBe(1)
    }
  })
})

describe('ProductGrid', () => {
  it('shows seven products and the See more tile', () => {
    renderGrid(<ProductGrid label="Featured pieces" products={makeProducts(7)} seeMore={SEE_MORE} showWishlist={false} />)
    const list = screen.getByRole('list', { name: 'Featured pieces' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(8)
    expect(within(list).getByRole('link', { name: 'See more' })).toHaveAttribute('href', '/shop')
  })

  it('drops the last product when an even count would orphan See more', () => {
    renderGrid(<ProductGrid label="Featured pieces" products={makeProducts(8)} seeMore={SEE_MORE} showWishlist={false} />)
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(names).toEqual(['Piece 1', 'Piece 2', 'Piece 3', 'Piece 4', 'Piece 5', 'Piece 6', 'Piece 7'])
    expect(screen.getAllByRole('listitem')).toHaveLength(8)
  })

  it('shows every product when there is no See more tile', () => {
    renderGrid(<ProductGrid label="Products" products={makeProducts(4)} showWishlist={false} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
    expect(screen.queryByRole('link', { name: 'See more' })).not.toBeInTheDocument()
  })

  it('renders nothing without products', () => {
    const { container } = renderGrid(<ProductGrid label="Featured pieces" products={[]} seeMore={SEE_MORE} />)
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
