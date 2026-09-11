import { Heart } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import { useWishlist } from '../../contexts/WishlistContext'
import styles from './WishlistButton.module.css'

interface Props {
  readonly productId: string
  /** Used in the icon button's accessible name, exactly as received. */
  readonly productName: string
  /** `icon`: heart only (product cards). `labelled`: heart + text (product page). */
  readonly appearance?: 'icon' | 'labelled'
}

/** Wishlist heart. Guests are sent to log in; failures show a toast. */
export function WishlistButton({ productId, productName, appearance = 'icon' }: Props) {
  const { user } = useAuth()
  const { isWishlisted, toggle } = useWishlist()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const saved = user !== null && isWishlisted(productId)

  const handleClick = () => {
    if (!user) {
      navigate('/auth/login', { state: { from: location } })
      return
    }
    toggle(productId).catch(() => {
      toast({ title: 'Could not update your wishlist', description: 'Please try again.', variant: 'danger' })
    })
  }

  const heart = <Heart size={16} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />

  if (appearance === 'labelled') {
    return (
      <button type="button" aria-pressed={saved} onClick={handleClick} className={styles.labelled}>
        {heart}
        <span>Save to wishlist</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${productName} to wishlist`}
      onClick={handleClick}
      className={styles.icon}
    >
      {heart}
    </button>
  )
}
