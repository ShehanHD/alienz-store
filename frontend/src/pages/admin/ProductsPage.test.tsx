import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { ToastProvider } from '@shehandon/vcs-ui'
import { ProductsPage } from './ProductsPage'

vi.mock('../../api/admin', () => ({
  getAdminProducts: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 }),
  deleteProduct: vi.fn(),
}))

it('shows empty products state', async () => {
  render(
    <ToastProvider>
      <MemoryRouter><ProductsPage /></MemoryRouter>
    </ToastProvider>,
  )
  await waitFor(() => expect(screen.getByText(/no products/i)).toBeInTheDocument())
})
