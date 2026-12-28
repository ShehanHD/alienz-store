import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Container } from '@shehandon/vcs-ui'
import { CoverCarousel } from '../../components/brand/CoverCarousel'
import { ProductCatalog } from '../../components/brand/ProductCatalog'
import { CollaboratorsSection } from '../../components/ui/CollaboratorsSection'
import { useCoverSlides } from '../../hooks/useCoverSlides'
import styles from './HomePage.module.css'

/** Catalog-first home: cover, full catalog, brand sections. Filtering or paging leaves only the catalog. */
export function HomePage() {
  const [params] = useSearchParams()
  const query = params.toString()
  const { slides, loading } = useCoverSlides()
  const shownQuery = useRef(query)
  const landing = query === ''

  // The sections around the catalog come and go with the query, so start each new view at the top.
  useEffect(() => {
    if (shownQuery.current === query) return
    shownQuery.current = query
    window.scrollTo(0, 0)
  }, [query])

  return (
    <>
      {landing && <CoverCarousel slides={slides} loading={loading} />}
      <ProductCatalog title="The Collection" />
      {landing && (
        <Container size="lg" padding={{ base: '4', md: '6' }}>
          <p className={styles.statement}>Designed for those who move differently.</p>
          <CollaboratorsSection />
        </Container>
      )}
    </>
  )
}
