import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTACT } from './contact'
import { SiteFooter } from './SiteFooter'

const mockSubmitEnquiry = vi.hoisted(() => vi.fn())
vi.mock('../../api/enquiries', () => ({ submitEnquiry: mockSubmitEnquiry }))

function renderFooter() {
  return render(
    <MemoryRouter>
      <SiteFooter />
    </MemoryRouter>,
  )
}

async function fillAndSend() {
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada')
  await user.type(screen.getByRole('textbox', { name: 'Email' }), 'ada@example.com')
  await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello')
  await user.click(screen.getByRole('button', { name: 'Send Message' }))
}

beforeEach(() => {
  mockSubmitEnquiry.mockReset()
})

describe('SiteFooter', () => {
  it('is a dark surface', () => {
    renderFooter()
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-mode', 'dark')
  })

  it('links to the shop, contact and privacy pages', () => {
    renderFooter()
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
  })

  it('shows the phone, email and social links', () => {
    renderFooter()
    expect(screen.getByRole('link', { name: '+39 389 143 8813' })).toHaveAttribute('href', 'tel:+393891438813')
    expect(screen.getByRole('link', { name: 'info@alienz.store' })).toHaveAttribute('href', 'mailto:info@alienz.store')
    const instagram = screen.getByRole('link', { name: 'Instagram' })
    expect(instagram).toHaveAttribute('href', CONTACT.instagramUrl)
    expect(instagram).toHaveAttribute('target', '_blank')
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', CONTACT.tiktokUrl)
  })

  it('sends the message and clears the form', async () => {
    mockSubmitEnquiry.mockResolvedValue({})
    renderFooter()
    await fillAndSend()
    expect(await screen.findByText("Message sent — we'll be in touch.")).toBeInTheDocument()
    expect(mockSubmitEnquiry).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com', phone: '', message: 'Hello' })
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('')
  })

  it('shows an error when sending fails', async () => {
    mockSubmitEnquiry.mockRejectedValue(new Error('offline'))
    renderFooter()
    await fillAndSend()
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to send. Please try again.')
  })
})
