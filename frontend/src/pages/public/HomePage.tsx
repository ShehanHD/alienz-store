import { useEffect, useState } from 'react'
import { Container, Grid } from '@shehandon/vcs-ui'
import { getProducts } from '../../api/products'
import { useNavbarCategories } from '../../hooks/useNavbarCategories'
import { EditorialHero } from '../../components/brand/EditorialHero'
import { CategoryTile } from '../../components/brand/CategoryTile'
import { SectionHeader } from '../../components/brand/SectionHeader'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { primaryImage } from '../../components/brand/productImages'
import { CollaboratorsSection } from '../../components/ui/CollaboratorsSection'
import type { Product } from '../../types'
import styles from './HomePage.module.css'

/** Up to 7 featured pieces; ProductGrid then shows an odd count beside "See more". */
const FEATURED_LIMIT = 7

function firstImageUrl(products: readonly Product[]): string | undefined {
  const first = products[0]
  return first ? primaryImage(first.images)?.url : undefined
}

export function HomePage() {
  const categories = useNavbarCategories()
  const [featured, setFeatured] = useState<readonly Product[]>([])
  const [heroImage, setHeroImage] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [tileImages, setTileImages] = useState<Readonly<Record<string, string>>>({})

  useEffect(() => {
    let active = true
    // allSettled: one failed request must not discard the other's good data.
    void Promise.allSettled([
      getProducts({ featured: true, page_size: FEATURED_LIMIT }),
      getProducts({ page_size: 1 }),
    ]).then(([featuredResult, newestResult]) => {
      if (!active) return
      // A failed request counts as no products: Featured hides, and the hero
      // keeps its placeholder only when neither request yields an image.
      const featuredItems = featuredResult.status === 'fulfilled' ? featuredResult.value.items : []
      const newestItems = newestResult.status === 'fulfilled' ? newestResult.value.items : []
      setFeatured(featuredItems)
      // The first featured product's primary image, else the newest product's.
      setHeroImage(firstImageUrl(featuredItems) ?? firstImageUrl(newestItems))
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (categories.length === 0) return
    let active = true
    // One request per category, in parallel. A failed request leaves that tile without an image.
    void Promise.all(
      categories.map((c) =>
        getProducts({ category: c.slug, page_size: 1 })
          .then((result) => [c.slug, firstImageUrl(result.items)] as const)
          .catch(() => [c.slug, undefined] as const),
      ),
    ).then((entries) => {
      if (!active) return
      const images: Record<string, string> = {}
      for (const [slug, url] of entries) {
        if (url) images[slug] = url
      }
      setTileImages(images)
    })
    return () => {
      active = false
    }
  }, [categories])

  const tileColumns = Math.min(Math.max(categories.length, 2), 4)

  return (
    <>
      <EditorialHero
        kicker="New Season"
        headline="Quiet Luxury,"
        accent="Made to Move"
        cta={{ label: 'Shop the edit', to: '/shop' }}
        imageUrl={heroImage}
        loading={loading}
      />

      <Container size="lg" padding={{ base: '4', md: '6' }}>
        {categories.length > 0 && (
          <section aria-label="Shop by category" className={styles.section}>
            <Grid columns={{ base: 1, md: tileColumns }} gap="6">
              {categories.map((c) => (
                <CategoryTile key={c.id} category={c} imageUrl={tileImages[c.slug]} />
              ))}
            </Grid>
          </section>
        )}

        {(loading || featured.length > 0) && (
          <section className={styles.section}>
            <SectionHeader title="Featured" />
            <ProductGrid
              label="Featured pieces"
              products={featured}
              loading={loading}
              skeletonCount={4}
              seeMore={{ to: '/shop' }}
            />
          </section>
        )}

        <p className={styles.statement}>Designed for those who move differently.</p>

        <CollaboratorsSection />
      </Container>
    </>
  )
}
