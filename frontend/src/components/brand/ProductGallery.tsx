import { useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { AspectRatio } from '@shehandon/vcs-ui'
import type { ProductImage } from '../../types'
import { FadeImage } from '../ui/FadeImage'
import { orderedImages } from './productImages'
import styles from './ProductGallery.module.css'

/** Horizontal travel (px) that counts as a swipe rather than a tap. */
const SWIPE_THRESHOLD = 40

interface Props {
  readonly images: readonly ProductImage[]
  /** Alt text of the main image: the product name, exactly as received. */
  readonly productName: string
}

/** Main image with a thumbnail strip; swipe left/right on touch screens. */
export function ProductGallery({ images, productName }: Props) {
  const ordered = orderedImages(images)
  const [index, setIndex] = useState(0)
  const touchStart = useRef<{ readonly x: number; readonly y: number } | null>(null)
  const active = ordered[Math.min(index, ordered.length - 1)]

  if (!active) {
    return (
      <AspectRatio ratio="3 / 4" className={styles.main}>
        <span className={styles.placeholder} aria-hidden="true" />
      </AspectRatio>
    )
  }

  const show = (next: number) => setIndex(Math.max(0, Math.min(next, ordered.length - 1)))

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    // A second finger means a pinch or two-finger gesture, not a swipe.
    const touch = e.touches.length === 1 ? e.touches[0] : undefined
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null
  }

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const start = touchStart.current
    const end = e.changedTouches[0]
    touchStart.current = null
    if (!start || !end) return
    const dx = end.clientX - start.x
    const dy = end.clientY - start.y
    // Mostly vertical travel is a page scroll, not a swipe.
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) <= Math.abs(dy)) return
    show(dx < 0 ? index + 1 : index - 1)
  }

  const handleTouchCancel = () => {
    touchStart.current = null
  }

  return (
    <div className={styles.gallery}>
      <AspectRatio
        ratio="3 / 4"
        className={styles.main}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      >
        <FadeImage key={active.id} src={active.url} alt={productName} className={styles.image} />
      </AspectRatio>
      {ordered.length > 1 && (
        <p className="visually-hidden" aria-live="polite">
          Image {ordered.indexOf(active) + 1} of {ordered.length}
        </p>
      )}
      {ordered.length > 1 && (
        <div className={styles.thumbs}>
          {ordered.map((image, i) => (
            <button
              key={image.id}
              type="button"
              aria-label={`View image ${i + 1}`}
              aria-pressed={image.id === active.id}
              onClick={() => show(i)}
              className={styles.thumb}
            >
              <img src={image.thumbnail_url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
