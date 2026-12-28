import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColumnDef } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Enquiry } from '../../types'
import { settle } from '../../test-utils'
import { EnquiriesPage } from './EnquiriesPage'

const api = vi.hoisted(() => ({ getAdminEnquiries: vi.fn(), updateEnquiryStatus: vi.fn() }))
vi.mock('../../api/enquiries', () => api)
// DataGrid only draws rows once it has a measured height, which jsdom never gives it.
vi.mock('@shehandon/vcs-ui', async (load) => ({
  ...(await load<object>()),
  DataGrid: ({ rows, columns }: { rows: (Enquiry & Record<string, unknown>)[]; columns: ColumnDef<Enquiry & Record<string, unknown>>[] }) => {
    const actions = columns.find((c) => c.field === 'actions')
    return rows.map((row) => <div key={row.id}>{actions?.renderCell?.(undefined, row, 'actions')}</div>)
  },
}))

const ENQUIRY: Enquiry = {
  id: 'e1', user_id: null, product_id: null, product_name: null, product_slug: null, product_thumbnail_url: null,
  name: 'Ada', email: 'ada@example.com', phone: '', message: 'Hi', size: '', color: '', quantity: 1,
  status: 'new', rejection_reason: null, created_at: '2026-03-05T10:00:00Z',
}
const names = () => screen.queryAllByRole('button', { name: /^(Mark read|Accept|Reject)$/ }).map((b) => b.getAttribute('aria-label'))

async function renderWith(status: Enquiry['status']) {
  api.getAdminEnquiries.mockResolvedValue({ items: [{ ...ENQUIRY, status }], total: 1, page: 1, page_size: 20 })
  render(<EnquiriesPage />)
  await settle()
}

beforeEach(() => {
  api.getAdminEnquiries.mockReset()
  api.updateEnquiryStatus.mockReset()
})

describe('EnquiriesPage actions', () => {
  it('names every icon', async () => {
    await renderWith('new')
    expect(names()).toEqual(['Mark read', 'Accept', 'Reject'])
  })

  it('offers no Mark read once read', async () => {
    await renderWith('read')
    expect(names()).toEqual(['Accept', 'Reject'])
  })

  it('offers nothing once accepted', async () => {
    await renderWith('accepted')
    expect(names()).toEqual([])
  })

  it('accepts an enquiry', async () => {
    api.updateEnquiryStatus.mockResolvedValue({ ...ENQUIRY, status: 'accepted' })
    await renderWith('new')
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    await settle()
    expect(api.updateEnquiryStatus).toHaveBeenCalledWith('e1', 'accepted', undefined)
    expect(names()).toEqual([])
  })
})
