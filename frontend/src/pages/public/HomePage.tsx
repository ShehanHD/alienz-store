import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Container } from '@shehandon/vcs-ui'
import { CoverCarousel } from '../../components/brand/CoverCarousel'
import { ProductCatalog } from '../../components/brand/ProductCatalog'
import { CollaboratorsSection } from '../../components/ui/CollaboratorsSection'
import { useCoverSlides } from '../../hooks/useCoverSlides'
import styles from './HomePage.module.css'

/** Catalog-first home: cover, full catalog, brand sections. */
export function HomePage() {
  const [params] = useSearchParams()
  const query = params.toString()
  const { slides, loading } = useCoverSlides()
  const shownQuery = useRef(query)
  const catalog = useRef<HTMLDivElement>(null)

  // Paging or filtering goes to the start of the products, just below the cover;
  // the unfiltered first page is the landing view, so it starts at the cover.
  useEffect(() => {
    if (shownQuery.current === query) return
    shownQuery.current = query
    if (query === '') window.scrollTo(0, 0)
    else catalog.current?.scrollIntoView()
  }, [query])

  return (
    <>
      <CoverCarousel slides={slides} loading={loading} />
      <div ref={catalog} className={styles.catalog}>
        <ProductCatalog title="The Collection" />
      </div>
      <Container size="lg" padding={{ base: '4', md: '6' }}>
        <p className={styles.statement}>Designed for those who move differently.</p>
        <CollaboratorsSection />
      </Container>
    </>
  )
}
