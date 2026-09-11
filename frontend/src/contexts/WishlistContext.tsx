import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { addToWishlist, getWishlist, removeFromWishlist } from '../api/wishlist'
import { useAuth } from '../hooks/useAuth'

export interface WishlistContextValue {
  /** True when the signed-in user has saved the product. Always false for guests. */
  readonly isWishlisted: (productId: string) => boolean
  /**
   * Saves or un-saves a product optimistically; reverts and rejects if the API call fails.
   * A toggle for a product whose request is still in flight is ignored.
   */
  readonly toggle: (productId: string) => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

const EMPTY: ReadonlySet<string> = new Set()

function withToggled(ids: ReadonlySet<string>, productId: string): ReadonlySet<string> {
  const next = new Set(ids)
  if (next.has(productId)) next.delete(productId)
  else next.add(productId)
  return next
}

/** Holds the signed-in user's saved product ids for every wishlist heart. */
export function WishlistProvider({ children }: { readonly children: ReactNode }) {
  const { user } = useAuth()
  const [ids, setIds] = useState<ReadonlySet<string>>(EMPTY)

  useEffect(() => {
    setIds(EMPTY)
    if (!user) return
    let active = true
    getWishlist()
      .then((items) => {
        if (active) setIds(new Set(items.map((item) => item.product_id)))
      })
      .catch(() => {
        // Hearts fall back to "not saved"; the account wishlist page reports load errors.
        if (active) setIds(EMPTY)
      })
    return () => {
      active = false
    }
  }, [user])

  // Ids with a request in flight: a second click before the first settles would
  // read the optimistic state and undo it with a second request.
  const inFlight = useRef<Set<string>>(new Set())

  const isWishlisted = useCallback((productId: string) => ids.has(productId), [ids])

  const toggle = useCallback(
    async (productId: string) => {
      if (inFlight.current.has(productId)) return
      inFlight.current.add(productId)
      const wasSaved = ids.has(productId)
      setIds((prev) => withToggled(prev, productId))
      try {
        if (wasSaved) await removeFromWishlist(productId)
        else await addToWishlist(productId)
      } catch (err) {
        setIds((prev) => withToggled(prev, productId))
        throw err
      } finally {
        inFlight.current.delete(productId)
      }
    },
    [ids],
  )

  const value = useMemo(() => ({ isWishlisted, toggle }), [isWishlisted, toggle])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider')
  return ctx
}
