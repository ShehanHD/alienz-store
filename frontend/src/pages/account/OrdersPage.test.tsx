import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Enquiry, PaginatedResponse } from '../../types'
import { OrdersPage } from './OrdersPage'

const mockGetMyEnquiries = vi.hoisted(() => vi.fn())
vi.mock('../../api/enquiries', () => ({ getMyEnquiries: mockGetMyEnquiries }))

function makeEnquiry(overrides: Partial<Enquiry> = {}): Enquiry {
  return {
    id: 'e1',
    user_id: 'u1',
    product_id: 'p1',
    product_name: 'Blue Dress',
    product_slug: 'blue-dress',
    product_thumbnail_url: 'https://cdn.test/blue-thumb.webp',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '+39 111',
    message: 'Is it lined?',
    size: 'M',
    color: 'Blue',
    quantity: 2,
    status: 'accepted',
    rejection_reason: null,
    created_at: '2026-03-05T12:00:00Z',
    ...overrides,
  }
}

function page(items: Enquiry[]): PaginatedResponse<Enquiry> {
  return { items, total: items.length, page: 1, page_size: 20 }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <OrdersPage />
    </MemoryRouter>,
  )
}

function terms(item: HTMLElement): (string | null)[] {
  return Array.from(item.querySelectorAll('dt'), (term) => term.textContent)
}

beforeEach(() => {
  mockGetMyEnquiries.mockReset()
})

describe('OrdersPage', () => {
  it('shows three skeleton cards while loading', () => {
    mockGetMyEnquiries.mockReturnValue(new Promise(() => {}))
    renderPage()
    const list = screen.getByRole('list', { name: 'Your enquiries' })
    expect(list).toHaveAttribute('aria-busy', 'true')
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
  })

  it('shows an error when the enquiries cannot be loaded', async () => {
    mockGetMyEnquiries.mockRejectedValue(new Error('offline'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load enquiries. Please try again.')
  })

  it('invites a customer without enquiries to explore the collection', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([]))
    renderPage()
    expect(await screen.findByText('No enquiries yet')).toBeInTheDocument()
    expect(screen.getByText('When you enquire about a piece, it appears here.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/shop')
  })

  it('shows a product enquiry with its thumbnail, link, details, message and status', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([makeEnquiry()]))
    renderPage()
    expect(await screen.findByRole('link', { name: 'Blue Dress' })).toHaveAttribute('href', '/shop/blue-dress')
    const item = screen.getByRole('listitem')
    const image = item.querySelector('img')
    expect(image).toHaveAttribute('src', 'https://cdn.test/blue-thumb.webp')
    expect(image).toHaveAttribute('alt', '')
    expect(terms(item)).toEqual(['Date', 'Size', 'Colour', 'Quantity'])
    expect(within(item).getByText('5 Mar 2026')).toBeInTheDocument()
    expect(within(item).getByText('M')).toBeInTheDocument()
    expect(within(item).getByText('Blue')).toBeInTheDocument()
    expect(within(item).getByText('2')).toBeInTheDocument()
    expect(within(item).getByText('Is it lined?')).toBeInTheDocument()
    expect(within(item).getByText('Accepted')).toBeInTheDocument()
  })

  it('shows a general enquiry without a product link, a thumbnail or empty details', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([
      makeEnquiry({
        product_id: null, product_name: null, product_slug: null, product_thumbnail_url: null,
        size: '', color: '', quantity: 1, status: 'new',
      }),
    ]))
    renderPage()
    expect(await screen.findByText('General enquiry')).toBeInTheDocument()
    const item = screen.getByRole('listitem')
    expect(within(item).queryByRole('link')).not.toBeInTheDocument()
    expect(item.querySelector('img')).toBeNull()
    expect(terms(item)).toEqual(['Date', 'Quantity'])
    expect(within(item).getByText('New')).toBeInTheDocument()
  })

  it('gives the reason for a rejected enquiry', async () => {
    mockGetMyEnquiries.mockResolvedValue(page([makeEnquiry({ status: 'rejected', rejection_reason: 'Sold out in M' })]))
    renderPage()
    expect(await screen.findByText('Reason: Sold out in M')).toBeInTheDocument()
    expect(screen.getByText('Rejected')).toBeInTheDocument()
  })
})
