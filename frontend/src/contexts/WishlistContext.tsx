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
  /**
   * Un-saves a product optimistically (the account wishlist page's Remove); restores it and
   * rejects if the API call fails. Ignored while a request for the product is in flight.
   */
  readonly remove: (productId: string) => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

const EMPTY: ReadonlySet<string> = new Set()

function withSaved(ids: ReadonlySet<string>, productId: string, saved: boolean): ReadonlySet<string> {
  if (ids.has(productId) === saved) return ids
  const next = new Set(ids)
  if (saved) next.add(productId)
  else next.delete(productId)
  return next
}

/**
 * One request per product at a time: a second click before the first request
 * settles would read the optimistic state and undo it, so it is ignored.
 */
async function runExclusive(inFlight: Set<string>, productId: string, run: () => Promise<void>): Promise<void> {
  if (inFlight.has(productId)) return
  inFlight.add(productId)
  try {
    await run()
  } finally {
    inFlight.delete(productId)
  }
}

/** Holds the signed-in user's saved product ids for every wishlist heart. */
export function WishlistProvider({ children }: { readonly children: ReactNode }) {
  const { user } = useAuth()
  // Keyed on the id: a profile save replaces the user object for the same person
  // (AuthContext.updateUser) and must not wipe and reload the hearts.
  const userId = user?.id
  const [ids, setIds] = useState<ReadonlySet<string>>(EMPTY)

  useEffect(() => {
    setIds(EMPTY)
    if (!userId) return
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
  }, [userId])

  // Ids with a request in flight (see runExclusive).
  const inFlight = useRef<Set<string>>(new Set())

  const isWishlisted = useCallback((productId: string) => ids.has(productId), [ids])

  const toggle = useCallback(
    (productId: string) =>
      runExclusive(inFlight.current, productId, async () => {
        const wasSaved = ids.has(productId)
        setIds((prev) => withSaved(prev, productId, !wasSaved))
        try {
          if (wasSaved) await removeFromWishlist(productId)
          else await addToWishlist(productId)
        } catch (err) {
          setIds((prev) => withSaved(prev, productId, wasSaved))
          throw err
        }
      }),
    [ids],
  )

  const remove = useCallback(
    (productId: string) =>
      runExclusive(inFlight.current, productId, async () => {
        const wasSaved = ids.has(productId)
        setIds((prev) => withSaved(prev, productId, false))
        try {
          await removeFromWishlist(productId)
        } catch (err) {
          setIds((prev) => withSaved(prev, productId, wasSaved))
          throw err
        }
      }),
    [ids],
  )

  const value = useMemo(() => ({ isWishlisted, toggle, remove }), [isWishlisted, toggle, remove])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider')
  return ctx
}
