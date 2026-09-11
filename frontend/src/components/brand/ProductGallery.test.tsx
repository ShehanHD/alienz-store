import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { makeImage } from '../../test-fixtures'
import { ProductGallery } from './ProductGallery'

const IMAGES = [
  makeImage({ id: 'a', url: 'a.webp', thumbnail_url: 'a-thumb.webp', sort_order: 1 }),
  makeImage({ id: 'b', url: 'b.webp', thumbnail_url: 'b-thumb.webp', sort_order: 0, is_primary: true }),
  makeImage({ id: 'c', url: 'c.webp', thumbnail_url: 'c-thumb.webp', sort_order: 2 }),
]

const mainImage = () => screen.getByRole('img', { name: 'Blue Dress' })

function swipe(fromX: number, toX: number) {
  fireEvent.touchStart(mainImage(), { touches: [{ clientX: fromX }] })
  fireEvent.touchEnd(mainImage(), { changedTouches: [{ clientX: toX }] })
}

describe('ProductGallery', () => {
  it('shows the primary image first as the main image', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    const thumbs = screen.getAllByRole('button')
    expect(thumbs.map((t) => t.getAttribute('aria-label'))).toEqual(['View image 1', 'View image 2', 'View image 3'])
    expect(thumbs[0]).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches the main image when a thumbnail is clicked', async () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    await userEvent.click(screen.getByRole('button', { name: 'View image 3' }))
    expect(mainImage()).toHaveAttribute('src', 'c.webp')
    expect(screen.getByRole('button', { name: 'View image 3' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('swipes to the next and the previous image', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    swipe(300, 200)
    expect(mainImage()).toHaveAttribute('src', 'a.webp')
    swipe(100, 250)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
  })

  it('ignores short movements and stops at the ends', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    swipe(300, 280)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    swipe(100, 300)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
  })

  it('ignores vertical drags, multi-touch and cancelled touches', () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    fireEvent.touchStart(mainImage(), { touches: [{ clientX: 300, clientY: 120 }] })
    fireEvent.touchEnd(mainImage(), { changedTouches: [{ clientX: 250, clientY: 500 }] })
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    fireEvent.touchStart(mainImage(), { touches: [{ clientX: 300, clientY: 100 }, { clientX: 320, clientY: 140 }] })
    fireEvent.touchEnd(mainImage(), { changedTouches: [{ clientX: 150, clientY: 100 }] })
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    fireEvent.touchStart(mainImage(), { touches: [{ clientX: 300, clientY: 100 }] })
    fireEvent.touchCancel(mainImage(), { changedTouches: [{ clientX: 300, clientY: 100 }] })
    fireEvent.touchEnd(mainImage(), { changedTouches: [{ clientX: 100, clientY: 100 }] })
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
  })

  it('announces the image position to screen readers', async () => {
    render(<ProductGallery images={IMAGES} productName="Blue Dress" />)
    expect(screen.getByText('Image 1 of 3')).toHaveAttribute('aria-live', 'polite')
    await userEvent.click(screen.getByRole('button', { name: 'View image 2' }))
    expect(screen.getByText('Image 2 of 3')).toHaveAttribute('aria-live', 'polite')
  })

  it('announces no position for a single image', () => {
    render(<ProductGallery images={[IMAGES[1]]} productName="Blue Dress" />)
    expect(screen.queryByText(/^Image \d+ of \d+$/)).not.toBeInTheDocument()
  })

  it('shows a placeholder without images', () => {
    const { container } = render(<ProductGallery images={[]} productName="Blue Dress" />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hides the thumbnail strip for a single image', () => {
    render(<ProductGallery images={[IMAGES[1]]} productName="Blue Dress" />)
    expect(mainImage()).toHaveAttribute('src', 'b.webp')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
