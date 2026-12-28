import { useEffect, useRef, useState } from 'react'
import type { FocusEvent, PointerEvent, TouchEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { Skeleton } from '@shehandon/vcs-ui'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { swipeDirection } from '../../utils/swipeDirection'
import type { TouchPoint } from '../../utils/swipeDirection'
import styles from './CoverCarousel.module.css'

export const SLIDE_INTERVAL_MS = 6000

const ICON = { size: 16, strokeWidth: 1.5, 'aria-hidden': true } as const

export interface CoverSlide {
  readonly id: string
  readonly imageUrl: string
  readonly headline: string | null
  /** In-app path the whole slide links to. */
  readonly to: string | null
}

interface Props {
  readonly slides: readonly CoverSlide[]
  readonly loading?: boolean
}

function SlideContent({ slide, eager }: { readonly slide: CoverSlide; readonly eager: boolean }) {
  const content = (
    <>
      <img src={slide.imageUrl} alt="" loading={eager ? 'eager' : 'lazy'} draggable={false} className={styles.image} />
      {slide.headline && <span className={styles.headline}>{slide.headline}</span>}
    </>
  )
  if (!slide.to) return <div className={styles.content}>{content}</div>
  return (
    <Link to={slide.to} className={styles.content} aria-label={slide.headline ? undefined : 'Shop now'} draggable={false}>
      {content}
    </Link>
  )
}

/** Full-width cover images. More than one rotates, with previous/next, dots, swipe and pause. */
export function CoverCarousel({ slides, loading = false }: Props) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const touchStart = useRef<TouchPoint | null>(null)

  const count = slides.length
  const current = Math.min(index, Math.max(count - 1, 0))
  const rotating = count > 1 && !reducedMotion && !paused && !hovered && !focused

  useEffect(() => {
    if (!rotating) return
    const timer = window.setTimeout(() => setIndex((current + 1) % count), SLIDE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [rotating, current, count])

  if (loading) {
    return (
      <div className={styles.cover} aria-hidden="true">
        <Skeleton variant="rect" animation="shimmer" className={styles.image} />
      </div>
    )
  }
  if (count === 0) return null

  const step = (by: number) => setIndex((current + by + count) % count)

  const togglePaused = () => {
    setPaused(!paused)
    // Play means play now, even though the pointer and focus are still on the button.
    setHovered(false)
    setFocused(false)
  }

  // Touch also fires pointerenter, but never "leaves", so only a mouse counts as hovering.
  const handlePointerEnter = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse') setHovered(true)
  }

  const handleBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
  }

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    // A second finger means a pinch, not a swipe.
    const touch = e.touches.length === 1 ? e.touches[0] : undefined
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null
  }

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const start = touchStart.current
    const end = e.changedTouches[0]
    touchStart.current = null
    if (count < 2 || !start || !end) return
    const direction = swipeDirection(start, { x: end.clientX, y: end.clientY })
    if (direction !== 0) step(direction)
  }

  return (
    <section
      aria-label="Highlights"
      aria-roledescription={count > 1 ? 'carousel' : undefined}
      className={styles.cover}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStart.current = null
      }}
    >
      <div aria-live={count > 1 && !rotating ? 'polite' : 'off'}>
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== current}
            className={`${styles.slide} ${i === current ? styles.slideActive : ''}`}
          >
            <SlideContent slide={slide} eager={i === 0} />
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className={styles.controls}>
          <button type="button" className={styles.control} aria-label="Previous cover" onClick={() => step(-1)}>
            <ChevronLeft {...ICON} />
          </button>
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              className={styles.dot}
              aria-label={`Show cover ${i + 1}`}
              aria-current={i === current ? 'true' : undefined}
              onClick={() => setIndex(i)}
            />
          ))}
          <button type="button" className={styles.control} aria-label="Next cover" onClick={() => step(1)}>
            <ChevronRight {...ICON} />
          </button>
          {!reducedMotion && (
            <button
              type="button"
              className={styles.control}
              aria-label={paused ? 'Play covers' : 'Pause covers'}
              onClick={togglePaused}
            >
              {paused ? <Play {...ICON} /> : <Pause {...ICON} />}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
