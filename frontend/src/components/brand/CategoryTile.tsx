import { Link } from 'react-router-dom'
import { AspectRatio } from '@shehandon/vcs-ui'
import type { Category } from '../../types'
import styles from './CategoryTile.module.css'

interface Props {
  readonly category: Category
  /** Primary image of the category's newest product. */
  readonly imageUrl?: string
}

/** Large image with a serif label, linking to the shop filtered by the category. */
export function CategoryTile({ category, imageUrl }: Props) {
  return (
    <Link to={`/shop?category=${category.slug}`} className={styles.tile}>
      <AspectRatio ratio="4 / 5" className={styles.media}>
        {imageUrl ? (
          <img src={imageUrl} alt="" loading="lazy" className={styles.image} />
        ) : (
          <span className={styles.placeholder} aria-hidden="true" />
        )}
      </AspectRatio>
      <span className={styles.label}>{category.name}</span>
    </Link>
  )
}
