import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthLayout } from './AuthLayout'

const featured = vi.hoisted(() => ({ url: undefined as string | undefined }))
vi.mock('../../hooks/useFeaturedImage', () => ({ useFeaturedImage: () => featured.url }))

const media = vi.hoisted(() => ({ belowMd: false }))
vi.mock('../../hooks/useMediaQuery', () => ({ useIsBelowMd: () => media.belowMd }))

const DEFAULT_SUBTITLE = 'Sign in to access your account, orders and wishlist.'

function renderLayout(brandSubtitle?: string) {
  return render(
    <MemoryRouter>
      <AuthLayout brandSubtitle={brandSubtitle}>
        <h1>Sign In</h1>
      </AuthLayout>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  featured.url = undefined
  media.belowMd = false
})

describe('AuthLayout', () => {
  it('shows the logo linking home, the headline, the default subtitle and the year', () => {
    renderLayout()
    const logo = screen.getByRole('img', { name: 'The Alienz' })
    expect(logo).toHaveAttribute('src', '/logo.png')
    expect(screen.getByRole('link', { name: 'The Alienz' })).toHaveAttribute('href', '/')
    expect(screen.getByText(/^Curated luxury/)).toHaveTextContent(/^Curated luxury\s*for the discerning few\.$/)
    expect(screen.getByText(DEFAULT_SUBTITLE)).toBeInTheDocument()
    expect(screen.getByText(`© ${new Date().getFullYear()} The Alienz`)).toBeInTheDocument()
  })

  it("uses the page's subtitle when given", () => {
    renderLayout('Create an account to save your favourites and track enquiries.')
    expect(screen.getByText('Create an account to save your favourites and track enquiries.')).toBeInTheDocument()
    expect(screen.queryByText(DEFAULT_SUBTITLE)).not.toBeInTheDocument()
  })

  it('shows the featured image as decoration only when there is one', () => {
    const { container, unmount } = renderLayout()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    unmount()

    featured.url = 'https://cdn.test/featured.webp'
    const view = renderLayout()
    const image = view.container.querySelector('img[src="https://cdn.test/featured.webp"]')
    expect(image).toHaveAttribute('alt', '')
  })

  it('does not render the featured image below md', () => {
    featured.url = 'https://cdn.test/featured.webp'
    media.belowMd = true
    const { container } = renderLayout()
    expect(container.querySelector('img[src="https://cdn.test/featured.webp"]')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'The Alienz' })).toBeInTheDocument()
  })

  it('links back to the store and renders the page content', () => {
    renderLayout()
    expect(screen.getByRole('link', { name: 'Back to store' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('heading', { level: 1, name: 'Sign In' })).toBeInTheDocument()
  })
})
