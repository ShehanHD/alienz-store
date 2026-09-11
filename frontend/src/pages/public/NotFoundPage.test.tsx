import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { NotFoundPage } from './NotFoundPage'

function renderAtUnknownPath() {
  render(
    <MemoryRouter initialEntries={['/no-such-page']}>
      <Routes>
        <Route path="/shop" element={<p>shop page</p>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('NotFoundPage', () => {
  it('shows the logo and the message', () => {
    renderAtUnknownPath()
    expect(screen.getByRole('img', { name: 'The Alienz' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'This page has moved on' })).toBeInTheDocument()
  })

  it('links to the shop', async () => {
    renderAtUnknownPath()
    const link = screen.getByRole('link', { name: 'Back to the shop' })
    expect(link).toHaveAttribute('href', '/shop')
    await userEvent.click(link)
    expect(screen.getByText('shop page')).toBeInTheDocument()
  })
})
