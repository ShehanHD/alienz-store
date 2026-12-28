import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product, User } from '../../types'
import { makeProduct } from '../../test-fixtures'
import { EnquiryDrawer } from './EnquiryDrawer'

const mockSubmitEnquiry = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null } = { user: null }
  return state
})

vi.mock('../../api/enquiries', () => ({ submitEnquiry: mockSubmitEnquiry }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth }))

const USER: User = {
  id: 'u1', email: 'ada@example.com', role: 'client', first_name: 'Ada', last_name: 'Lovelace',
  phone: '+39 111', is_active: true, created_at: '',
}
const USER_NO_PHONE: User = { ...USER, phone: '' }
const DRESS = makeProduct({ id: 'p1', sizes: ['S', 'M'], colors: ['Blue', 'Black'] })
const COLORS = [{ name: 'Blue', hex: '#1d3a8a' }, { name: 'Black', hex: '#000000' }]
const SENT = "Enquiry sent! We'll be in touch."

interface HarnessProps {
  readonly product?: Product
  readonly initialSize?: string
  readonly initialColor?: string
}

function Harness({ product = DRESS, initialSize = '', initialColor = '' }: HarnessProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Enquire about this piece</button>
      <EnquiryDrawer
        open={open}
        onClose={() => setOpen(false)}
        product={product}
        colors={COLORS}
        initialSize={initialSize}
        initialColor={initialColor}
      />
    </>
  )
}

async function openDrawer(props: HarnessProps = {}) {
  const user = userEvent.setup()
  render(<Harness {...props} />)
  await user.click(screen.getByRole('button', { name: 'Enquire about this piece' }))
  const drawer = screen.getByRole('dialog', { name: 'Enquire' })
  await waitFor(() => expect(drawer).toHaveFocus())
  return { user, drawer }
}

beforeEach(() => {
  auth.user = USER
  mockSubmitEnquiry.mockReset()
})

describe('EnquiryDrawer', () => {
  it('pre-fills the size and colour chosen on the page', async () => {
    const { drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    expect(within(drawer).getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true')
    expect(within(drawer).getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the chosen colour on a second click', async () => {
    const { user, drawer } = await openDrawer({ initialColor: 'Blue' })
    await user.click(within(drawer).getByRole('button', { name: 'Blue' }))
    expect(within(drawer).getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('blocks sending without a size when the product has sizes', async () => {
    const { user, drawer } = await openDrawer({ initialColor: 'Blue' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(within(drawer).getByRole('alert')).toHaveTextContent('Please select a size.')
    expect(mockSubmitEnquiry).not.toHaveBeenCalled()
  })

  it('blocks sending without a colour when the product has colours', async () => {
    const { user, drawer } = await openDrawer({ initialSize: 'S' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(within(drawer).getByRole('alert')).toHaveTextContent('Please select a colour.')
    expect(mockSubmitEnquiry).not.toHaveBeenCalled()
  })

  it('sends without size or colour when the product has none', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ product: makeProduct({ id: 'p2' }) })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith(expect.objectContaining({ size: '', color: '', product_id: 'p2' }))
  })

  it("sends a signed-in user's profile details with the selection", async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    expect(within(drawer).queryByRole('textbox', { name: /^Name/ })).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('textbox', { name: /^Phone/ })).not.toBeInTheDocument()
    await user.click(within(drawer).getByRole('button', { name: 'Increment' }))
    await user.type(within(drawer).getByRole('textbox', { name: /^Message/ }), 'Is it lined?')
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({
      name: 'Ada Lovelace', email: 'ada@example.com', phone: '+39 111',
      size: 'M', color: 'Blue', quantity: 2, message: 'Is it lined?', product_id: 'p1',
    })
  })

  it('asks guests for their name, email and phone', async () => {
    auth.user = null
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'S', initialColor: 'Black' })
    await user.type(within(drawer).getByRole('textbox', { name: /^Name/ }), 'Bea')
    await user.type(within(drawer).getByRole('textbox', { name: /^Email/ }), 'bea@example.com')
    await user.type(within(drawer).getByRole('textbox', { name: /^Phone/ }), '+39 222')
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({
      name: 'Bea', email: 'bea@example.com', phone: '+39 222',
      size: 'S', color: 'Black', quantity: 1, message: '', product_id: 'p1',
    })
  })

  it('asks a signed-in customer with no phone on file for one', async () => {
    auth.user = USER_NO_PHONE
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    expect(within(drawer).queryByRole('textbox', { name: /^Name/ })).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('textbox', { name: /^Email/ })).not.toBeInTheDocument()
    await user.type(within(drawer).getByRole('textbox', { name: /^Phone/ }), '+39 333')
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({
      name: 'Ada Lovelace', email: 'ada@example.com', phone: '+39 333',
      size: 'M', color: 'Blue', quantity: 1, message: '', product_id: 'p1',
    })
  })

  it('moves focus to the confirmation after a successful send', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    const { user, drawer } = await openDrawer({ initialSize: 'M', initialColor: 'Blue' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByText(SENT)).toHaveFocus()
  })

  it('shows an error when sending fails', async () => {
    mockSubmitEnquiry.mockRejectedValue(new Error('offline'))
    const { user, drawer } = await openDrawer({ initialSize: 'S', initialColor: 'Black' })
    await user.click(within(drawer).getByRole('button', { name: 'Send Enquiry' }))
    expect(await within(drawer).findByRole('alert')).toHaveTextContent('Failed to send enquiry. Please try again.')
  })

  it('closes on Esc and returns focus to the trigger', async () => {
    const { user } = await openDrawer()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Enquire about this piece' })).toHaveFocus()
  })
})
