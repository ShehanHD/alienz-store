import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { ButtonLink } from './ButtonLink'

function renderAtHome(ui: ReactElement) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={ui} />
        <Route path="/shop" element={<p>shop page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ButtonLink', () => {
  it('renders a real link to the target', () => {
    renderAtHome(<ButtonLink to="/shop">Shop the edit</ButtonLink>)
    expect(screen.getByRole('link', { name: 'Shop the edit' })).toHaveAttribute('href', '/shop')
  })

  it('navigates in-app on a plain click', async () => {
    renderAtHome(<ButtonLink to="/shop">Shop the edit</ButtonLink>)
    await userEvent.click(screen.getByRole('link', { name: 'Shop the edit' }))
    expect(screen.getByText('shop page')).toBeInTheDocument()
  })

  it('uses the brand variant', () => {
    renderAtHome(<ButtonLink to="/shop" variant="secondary">Browse</ButtonLink>)
    expect(screen.getByRole('link', { name: 'Browse' }).className).toMatch(/_btn--outline_/)
  })
})
