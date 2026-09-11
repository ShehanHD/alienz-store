import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { EditorialHero } from './EditorialHero'

const COPY = {
  kicker: 'New Season',
  headline: 'Quiet Luxury,',
  accent: 'Made to Move',
  cta: { label: 'Shop the edit', to: '/shop' },
}

function renderHero(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('EditorialHero', () => {
  it('renders the kicker and the headline with its italic accent', () => {
    renderHero(<EditorialHero {...COPY} />)
    expect(screen.getByText('New Season')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Luxury, Made to Move' })).toBeInTheDocument()
    expect(screen.getByText('Made to Move').tagName).toBe('EM')
  })

  it('links the call to action', () => {
    renderHero(<EditorialHero {...COPY} />)
    expect(screen.getByRole('link', { name: 'Shop the edit' })).toHaveAttribute('href', '/shop')
  })

  it('shows the image when given', () => {
    const { container } = renderHero(<EditorialHero {...COPY} imageUrl="https://cdn.test/hero.webp" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn.test/hero.webp')
  })

  it('shows no image while loading or without one', () => {
    const { container, unmount } = renderHero(<EditorialHero {...COPY} imageUrl="https://cdn.test/hero.webp" loading />)
    expect(container.querySelector('img')).toBeNull()
    unmount()
    const second = renderHero(<EditorialHero {...COPY} />)
    expect(second.container.querySelector('img')).toBeNull()
  })
})
