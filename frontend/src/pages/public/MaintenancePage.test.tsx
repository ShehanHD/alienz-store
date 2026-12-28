import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MaintenancePage } from './MaintenancePage'

describe('MaintenancePage', () => {
  it('shows the logo and the maintenance message', () => {
    render(<MaintenancePage />)
    expect(screen.getByRole('img', { name: 'The Alienz' })).toHaveAttribute('src', '/logo.png')
    expect(screen.getByRole('heading', { level: 1, name: "We'll be back soon" })).toBeInTheDocument()
    expect(screen.getByText('The store is temporarily down for maintenance.')).toBeInTheDocument()
  })
})
