import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { SectionHeader } from './SectionHeader'

describe('SectionHeader', () => {
  it('renders the title as a level-2 heading', () => {
    render(<MemoryRouter><SectionHeader title="Featured" /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 2, name: 'Featured' })).toBeInTheDocument()
  })

  it('renders the action as an in-app link', () => {
    render(
      <MemoryRouter>
        <SectionHeader title="Featured" action={{ label: 'View all', to: '/shop' }} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/shop')
  })

  it('renders no link without an action', () => {
    render(<MemoryRouter><SectionHeader title="Featured" /></MemoryRouter>)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
