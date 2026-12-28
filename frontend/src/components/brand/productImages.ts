import type { ProductImage } from '../../types'

function bySortOrder(images: readonly ProductImage[]): ProductImage[] {
  return [...images].sort((a, b) => a.sort_order - b.sort_order)
}

/** The image flagged primary, else the first by sort_order. */
export function primaryImage(images: readonly ProductImage[]): ProductImage | undefined {
  return images.find((i) => i.is_primary) ?? bySortOrder(images)[0]
}

/** The first image by sort_order that is not the primary one (the card's hover image). */
export function secondaryImage(images: readonly ProductImage[]): ProductImage | undefined {
  const primary = primaryImage(images)
  return bySortOrder(images).find((i) => i.id !== primary?.id)
}

/** Gallery order: the primary image first, then the rest by sort_order. */
export function orderedImages(images: readonly ProductImage[]): ProductImage[] {
  const primary = primaryImage(images)
  if (!primary) return []
  return [primary, ...bySortOrder(images).filter((i) => i.id !== primary.id)]
}
