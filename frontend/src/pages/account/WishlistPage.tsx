import { useEffect, useState } from 'react'
import { EmptyState } from '@shehandon/vcs-ui'
import { getWishlist } from '../../api/wishlist'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useWishlist } from '../../contexts/WishlistContext'
import type { WishlistItem } from '../../types'
import styles from './WishlistPage.module.css'

const GRID_LABEL = 'Your wishlist'

/** The signed-in customer's saved pieces, each with a Remove action. Route: /account/wishlist. */
export function WishlistPage() {
  const confirm = useConfirm()
  // Removing through the context keeps the storefront's hearts in sync with this list.
  const { remove } = useWishlist()
  const [items, setItems] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getWishlist()
      .then(setItems)
      .catch(() => setError('Failed to load wishlist. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleRemove(productId: string) {
    const ok = await confirm('Remove this item from your wishlist?', { title: 'Remove from Wishlist', confirmLabel: 'Remove', variant: 'danger' })
    if (!ok) return
    try {
      await remove(productId)
      setItems((prev) => prev.filter((item) => item.product_id !== productId))
    } catch {
      setError('Failed to remove item. Please try again.')
    }
  }

  const products = items.flatMap((item) => (item.product ? [item.product] : []))

  return (
    <>
      <h2 className="visually-hidden">Wishlist</h2>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {loading && <ProductGrid label={GRID_LABEL} products={[]} loading skeletonCount={4} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart on any piece to save it here."
          action={<ButtonLink to="/shop">Explore the collection</ButtonLink>}
        />
      )}
      {!loading && products.length > 0 && (
        <ProductGrid
          label={GRID_LABEL}
          products={products}
          showWishlist={false}
          renderAction={(product) => (
            <Button
              variant="tertiary"
              onClick={() => void handleRemove(product.id)}
              aria-label={`Remove ${product.name} from wishlist`}
            >
              Remove
            </Button>
          )}
        />
      )}
    </>
  )
}
