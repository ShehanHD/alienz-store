import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CoverCarousel, SLIDE_INTERVAL_MS } from './CoverCarousel'
import type { CoverSlide } from './CoverCarousel'

const media = vi.hoisted(() => ({ reduced: false }))
vi.mock('../../hooks/useMediaQuery', () => ({ useMediaQuery: () => media.reduced }))

const SLIDES: CoverSlide[] = [
  { id: 'a', imageUrl: 'https://cdn.test/a.webp', headline: 'New Season', to: '/shop?category=women' },
  { id: 'b', imageUrl: 'https://cdn.test/b.webp', headline: null, to: '/shop' },
  { id: 'c', imageUrl: 'https://cdn.test/c.webp', headline: 'Quiet', to: null },
]

function renderCarousel(slides: readonly CoverSlide[] = SLIDES, loading = false) {
  return render(<MemoryRouter><CoverCarousel slides={slides} loading={loading} /></MemoryRouter>)
}
/** The only slide exposed to assistive tech. */
const current = () => screen.getByRole('group').getAttribute('aria-label')
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const wait = (ms = SLIDE_INTERVAL_MS) => act(() => { vi.advanceTimersByTime(ms) })
const carousel = () => screen.getByRole('region', { name: 'Highlights' })
function swipe(fromX: number, toX: number) {
  fireEvent.touchStart(carousel(), { touches: [{ clientX: fromX, clientY: 0 }] })
  fireEvent.touchEnd(carousel(), { changedTouches: [{ clientX: toX, clientY: 0 }] })
}

beforeEach(() => {
  media.reduced = false
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('CoverCarousel', () => {
  it('links a slide by its headline, or as Shop now without one', () => {
    renderCarousel()
    expect(screen.getByRole('link', { name: 'New Season' })).toHaveAttribute('href', '/shop?category=women')
    click('Next cover')
    expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', '/shop')
    click('Next cover')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('moves with previous, next and the dots, wrapping at the ends', () => {
    renderCarousel()
    click('Previous cover')
    expect(current()).toBe('3 of 3')
    click('Next cover')
    expect(current()).toBe('1 of 3')
    click('Show cover 2')
    expect(current()).toBe('2 of 3')
    expect(screen.getByRole('button', { name: 'Show cover 2' })).toHaveAttribute('aria-current', 'true')
  })

  it('moves on a swipe but not on a tap', () => {
    renderCarousel()
    swipe(200, 100)
    expect(current()).toBe('2 of 3')
    swipe(100, 200)
    expect(current()).toBe('1 of 3')
    swipe(100, 90)
    expect(current()).toBe('1 of 3')
  })

  it('advances on a timer and wraps', () => {
    renderCarousel()
    wait(SLIDE_INTERVAL_MS - 1)
    expect(current()).toBe('1 of 3')
    wait(1)
    expect(current()).toBe('2 of 3')
    wait()
    wait()
    expect(current()).toBe('1 of 3')
  })

  it('stays paused until Play, which resumes even with focus on the button', () => {
    renderCarousel()
    act(() => screen.getByRole('button', { name: 'Pause covers' }).focus())
    click('Pause covers')
    wait()
    expect(current()).toBe('1 of 3')
    click('Play covers')
    wait()
    expect(current()).toBe('2 of 3')
  })

  it('waits while focused', () => {
    renderCarousel()
    const link = screen.getByRole('link', { name: 'New Season' })
    act(() => link.focus())
    wait()
    expect(current()).toBe('1 of 3')
    act(() => link.blur())
    wait()
    expect(current()).toBe('2 of 3')
  })

  it('never advances by itself with reduced motion', () => {
    media.reduced = true
    renderCarousel()
    wait(SLIDE_INTERVAL_MS * 3)
    expect(current()).toBe('1 of 3')
    expect(screen.queryByRole('button', { name: 'Pause covers' })).not.toBeInTheDocument()
  })

  it('shows a single cover without controls', () => {
    renderCarousel(SLIDES.slice(0, 1))
    expect(screen.getByRole('link', { name: 'New Season' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders nothing without covers, and no image while loading', () => {
    const { container, unmount } = renderCarousel([])
    expect(container).toBeEmptyDOMElement()
    unmount()
    expect(renderCarousel([], true).container.querySelector('img')).toBeNull()
  })
})
