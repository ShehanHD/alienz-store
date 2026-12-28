import type { ReactNode } from 'react'
import { Grid } from '@shehandon/vcs-ui'
import type { Product } from '../../types'
import { ProductCard, ProductCardSkeleton } from './ProductCard'
import styles from './ProductGrid.module.css'

/** Phones 2, tablets and half-width windows (from 640px) 3, laptops (from 1024px) 4. */
const COLUMNS = { base: 2, sm: 3, lg: 4 } as const
const GAP = { base: '4', md: '6' } as const

interface Props {
  /** Accessible name of the list, e.g. "Featured pieces". */
  readonly label: string
  readonly products: readonly Product[]
  readonly loading?: boolean
  readonly skeletonCount?: number
  readonly showWishlist?: boolean
  /** Rendered after each product's card, in the same list item (not for skeletons): e.g. the wishlist's Remove. */
  readonly renderAction?: (product: Product) => ReactNode
}

/** Responsive product list (2 / 3 / 4 columns). */
export function ProductGrid({
  label,
  products,
  loading = false,
  skeletonCount = 12,
  showWishlist = true,
  renderAction,
}: Props) {
  if (loading) {
    return (
      <Grid as="ul" role="list" aria-label={label} aria-busy="true" columns={COLUMNS} gap={GAP} className={styles.grid}>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <li key={i}>
            <ProductCardSkeleton />
          </li>
        ))}
      </Grid>
    )
  }

  if (products.length === 0) return null

  return (
    // role="list": Safari/VoiceOver drops list semantics from a list-style: none list.
    <Grid as="ul" role="list" aria-label={label} columns={COLUMNS} gap={GAP} className={styles.grid}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} showWishlist={showWishlist} />
          {renderAction && <div className={styles.action}>{renderAction(product)}</div>}
        </li>
      ))}
    </Grid>
  )
}
