import { Link } from 'react-router-dom'
import { AspectRatio, Card, CardBody, CardMedia, Skeleton } from '@shehandon/vcs-ui'
import type { Product } from '../../types'
import { FadeImage } from '../ui/FadeImage'
import { formatPrice } from './formatPrice'
import { primaryImage, secondaryImage } from './productImages'
import { WishlistButton } from './WishlistButton'
import styles from './ProductCard.module.css'

interface Props {
  readonly product: Product
  /** Shows the wishlist heart (default). The account wishlist page turns it off. */
  readonly showWishlist?: boolean
}

/** 3:4 product card: hover swaps to the second image and zooms; serif name, bronze price, a label on featured pieces. */
export function ProductCard({ product, showWishlist = true }: Props) {
  const primary = primaryImage(product.images)
  const secondary = secondaryImage(product.images)

  return (
    <Card padding="none" className={styles.card}>
      <Link to={`/shop/${product.slug}`} className={styles.link}>
        <CardMedia className={styles.media}>
          <AspectRatio ratio="3 / 4" className={styles.frame}>
            {primary ? (
              <>
                <FadeImage src={primary.thumbnail_url} alt="" className={styles.image} />
                {secondary && (
                  <img src={secondary.thumbnail_url} alt="" loading="lazy" className={`${styles.image} ${styles.hoverImage}`} />
                )}
              </>
            ) : (
              <span className={styles.placeholder} aria-hidden="true" />
            )}
          </AspectRatio>
          {/* Outside AspectRatio, which stretches its children to fill the frame. */}
          {product.is_featured && <span className={styles.featured}>Featured</span>}
        </CardMedia>
        <CardBody className={styles.body}>
          <h3 className={styles.name}>{product.name}</h3>
          <p className={styles.price}>{formatPrice(product.price)}</p>
        </CardBody>
      </Link>
      {showWishlist && (
        <div className={styles.wishlist}>
          <WishlistButton productId={product.id} productName={product.name} />
        </div>
      )}
    </Card>
  )
}

/** Loading placeholder with the card's exact footprint (no layout shift). */
export function ProductCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <AspectRatio ratio="3 / 4" className={styles.frame}>
        <Skeleton variant="rect" animation="shimmer" className={styles.skeletonImage} />
      </AspectRatio>
      <div className={styles.body}>
        <Skeleton variant="text" animation="shimmer" className={styles.skeletonName} />
        <Skeleton variant="text" animation="shimmer" className={styles.skeletonPrice} />
      </div>
    </div>
  )
}
