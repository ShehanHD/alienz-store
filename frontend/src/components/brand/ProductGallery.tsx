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
  const touchStartX = useRef<number | null>(null)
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
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const start = touchStartX.current
    const end = e.changedTouches[0]?.clientX
    touchStartX.current = null
    if (start === null || end === undefined) return
    const delta = end - start
    if (Math.abs(delta) < SWIPE_THRESHOLD) return
    show(delta < 0 ? index + 1 : index - 1)
  }

  return (
    <div className={styles.gallery}>
      <AspectRatio ratio="3 / 4" className={styles.main} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <FadeImage key={active.id} src={active.url} alt={productName} className={styles.image} />
      </AspectRatio>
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
