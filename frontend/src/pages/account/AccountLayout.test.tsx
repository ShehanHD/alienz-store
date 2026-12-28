import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AccountLayout } from './AccountLayout'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AccountLayout />}>
          <Route path="/account" element={<p>Overview content</p>} />
          <Route path="/account/orders" element={<p>Enquiries content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

function currentTabs(): (string | null)[] {
  const nav = screen.getByRole('navigation', { name: 'Account' })
  return within(nav)
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent)
}

describe('AccountLayout', () => {
  it('shows the My Account heading and links to the four account pages', () => {
    renderAt('/account')
    expect(screen.getByRole('heading', { level: 1, name: 'My Account' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Account' })
    expect(within(nav).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Overview', '/account'],
      ['Enquiries', '/account/orders'],
      ['Wishlist', '/account/wishlist'],
      ['Profile', '/account/profile'],
    ])
  })

  it('marks only Overview as the current page on /account', () => {
    renderAt('/account')
    expect(currentTabs()).toEqual(['Overview'])
  })

  it('marks only Enquiries as the current page on /account/orders', () => {
    renderAt('/account/orders')
    expect(currentTabs()).toEqual(['Enquiries'])
  })

  it('renders the account page below the tabs', () => {
    renderAt('/account/orders')
    expect(screen.getByText('Enquiries content')).toBeInTheDocument()
  })
})
