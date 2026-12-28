import { useEffect, useState } from 'react'
import { getProducts } from '../api/products'
import { primaryImage } from '../components/brand/productImages'

/**
 * The first featured product's primary image URL, for the auth brand panel.
 * Undefined until it loads, and when there is no featured product or image.
 */
export function useFeaturedImage(): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined)

  useEffect(() => {
    let active = true
    getProducts({ featured: true, page_size: 1 })
      .then((page) => {
        const first = page.items[0]
        const image = first ? primaryImage(first.images) : undefined
        if (active && image) setUrl(image.url)
      })
      .catch(() => {
        // The image is decorative and the brand panel is complete without it,
        // so a failed request leaves it out.
      })
    return () => {
      active = false
    }
  }, [])

  return url
}
