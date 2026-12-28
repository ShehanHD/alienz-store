import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PrivacyPage } from './PrivacyPage'

describe('PrivacyPage', () => {
  it('says who is responsible, how to reach them and where to complain', () => {
    render(<PrivacyPage />, { wrapper: MemoryRouter })
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument()
    expect(screen.getByText(/The Alienz runs alienz.store and is responsible/)).toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'info@alienz.store' })) {
      expect(link).toHaveAttribute('href', 'mailto:info@alienz.store')
    }
    expect(screen.getByRole('link', { name: /Garante/ })).toHaveAttribute('href', 'https://www.garanteprivacy.it')
  })
})
