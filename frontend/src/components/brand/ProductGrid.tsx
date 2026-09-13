import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Grid } from '@shehandon/vcs-ui'
import type { Product } from '../../types'
import { ProductCard, ProductCardSkeleton } from './ProductCard'
import styles from './ProductGrid.module.css'

/** 2 columns below lg, 4 from lg (1024px). productsBesideSeeMore relies on these counts. */
const COLUMNS = { base: 2, lg: 4 } as const
const GAP = { base: '4', md: '6' } as const

export interface ProductGridSeeMore {
  readonly to: string
  readonly label?: string
}

interface Props {
  /** Accessible name of the list, e.g. "Featured pieces". */
  readonly label: string
  readonly products: readonly Product[]
  /** Trailing link tile. The grid then shows an odd number of products (see below). */
  readonly seeMore?: ProductGridSeeMore
  readonly loading?: boolean
  readonly skeletonCount?: number
  readonly showWishlist?: boolean
  /** Rendered after each product's card, in the same list item (not for skeletons): e.g. the wishlist's Remove. */
  readonly renderAction?: (product: Product) => ReactNode
}

/**
 * How many products to show beside a trailing "See more" tile so the tile never
 * sits alone on a row. With c columns the tile is alone when (n + 1) % c === 1,
 * i.e. when n is a multiple of c. The grid uses 2 and 4 columns; an odd n is a
 * multiple of neither, so an even count drops its last product. Zero products
 * means no tile either.
 */
export function productsBesideSeeMore(count: number): number {
  if (count <= 0) return 0
  return count % 2 === 0 ? count - 1 : count
}

/** Responsive product list (2 / 4 columns) with an optional "See more" tile. */
export function ProductGrid({
  label,
  products,
  seeMore,
  loading = false,
  skeletonCount = 8,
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

  const shown = seeMore ? products.slice(0, productsBesideSeeMore(products.length)) : products
  if (shown.length === 0) return null

  return (
    // role="list": Safari/VoiceOver drops list semantics from a list-style: none list.
    <Grid as="ul" role="list" aria-label={label} columns={COLUMNS} gap={GAP} className={styles.grid}>
      {shown.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} showWishlist={showWishlist} />
          {renderAction && <div className={styles.action}>{renderAction(product)}</div>}
        </li>
      ))}
      {seeMore && (
        <li>
          <Link to={seeMore.to} className={styles.seeMore}>
            <span className={styles.seeMoreLabel}>
              {seeMore.label ?? 'See more'}
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </span>
          </Link>
        </li>
      )}
    </Grid>
  )
}
