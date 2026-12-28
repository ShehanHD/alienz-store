import { useEffect, useState } from 'react'
import { getCovers } from '../api/covers'
import { getProducts } from '../api/products'
import { primaryImage } from '../components/brand/productImages'
import type { CoverSlide } from '../components/brand/CoverCarousel'

const MAX_FALLBACK_SLIDES = 5

async function managedSlides(): Promise<CoverSlide[]> {
  const covers = await getCovers()
  return covers.map((c) => ({ id: c.id, imageUrl: c.image_url, headline: c.headline, to: c.link_path }))
}

async function featuredSlides(): Promise<CoverSlide[]> {
  const page = await getProducts({ featured: true })
  return page.items
    .flatMap((product) => {
      const image = primaryImage(product.images)
      return image
        ? [{ id: product.id, imageUrl: image.url, headline: product.name, to: `/shop/${product.slug}` }]
        : []
    })
    .slice(0, MAX_FALLBACK_SLIDES)
}

async function loadSlides(): Promise<CoverSlide[]> {
  // A failed covers request is treated like having no covers.
  const managed = await managedSlides().catch(() => [])
  return managed.length > 0 ? managed : featuredSlides()
}

export interface CoverSlidesState {
  readonly slides: readonly CoverSlide[]
  readonly loading: boolean
}

/** The covers set in admin; without any, up to five featured products that have an image. */
export function useCoverSlides(): CoverSlidesState {
  const [state, setState] = useState<CoverSlidesState>({ slides: [], loading: true })

  useEffect(() => {
    let active = true
    loadSlides()
      // The page is complete without a cover, so a failure leaves it out.
      .catch((): CoverSlide[] => [])
      .then((slides) => {
        if (active) setState({ slides, loading: false })
      })
    return () => {
      active = false
    }
  }, [])

  return state
}
