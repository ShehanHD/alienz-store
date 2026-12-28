import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTACT } from '../../components/brand/contact'
import { ContactPage } from './ContactPage'

const mockSubmitEnquiry = vi.hoisted(() => vi.fn())
vi.mock('../../api/enquiries', () => ({ submitEnquiry: mockSubmitEnquiry }))

function renderContact() {
  render(
    <MemoryRouter>
      <ContactPage />
    </MemoryRouter>,
  )
}

async function fillAndSend() {
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: /^Name/ }), 'Ada')
  await user.type(screen.getByRole('textbox', { name: /^Email/ }), 'ada@example.com')
  await user.type(screen.getByRole('textbox', { name: /^Message/ }), 'Hello')
  await user.click(screen.getByRole('button', { name: 'Send Message' }))
}

beforeEach(() => {
  mockSubmitEnquiry.mockReset()
})

describe('ContactPage', () => {
  it('shows the contact details', () => {
    renderContact()
    expect(screen.getByRole('heading', { level: 1, name: 'Contact' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '+39 389 143 8813' })).toHaveAttribute('href', 'tel:+393891438813')
    expect(screen.getByRole('link', { name: 'info@alienz.store' })).toHaveAttribute('href', 'mailto:info@alienz.store')
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', CONTACT.instagramUrl)
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', CONTACT.tiktokUrl)
  })

  it('sends the message and thanks the visitor', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    renderContact()
    await fillAndSend()
    expect(await screen.findByText("Thanks! We'll be in touch.")).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com', phone: '', message: 'Hello' })
  })

  it('moves focus to the thank-you message after sending', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    renderContact()
    await fillAndSend()
    expect(await screen.findByText("Thanks! We'll be in touch.")).toHaveFocus()
  })

  it('shows an error when sending fails', async () => {
    mockSubmitEnquiry.mockRejectedValue(new Error('offline'))
    renderContact()
    await fillAndSend()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to send. Please try again.')
  })
})
