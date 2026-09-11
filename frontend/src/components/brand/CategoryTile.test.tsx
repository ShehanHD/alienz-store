import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { Category } from '../../types'
import { CategoryTile } from './CategoryTile'

const WOMEN: Category = { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true }

describe('CategoryTile', () => {
  it('links to the shop filtered by the category', () => {
    render(<MemoryRouter><CategoryTile category={WOMEN} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Women' })).toHaveAttribute('href', '/shop?category=women')
  })

  it('shows the image when given and a placeholder otherwise', () => {
    const { container, rerender } = render(
      <MemoryRouter><CategoryTile category={WOMEN} imageUrl="https://cdn.test/women.webp" /></MemoryRouter>,
    )
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/women.webp')
    rerender(<MemoryRouter><CategoryTile category={WOMEN} /></MemoryRouter>)
    expect(container.querySelector('img')).toBeNull()
  })
})
