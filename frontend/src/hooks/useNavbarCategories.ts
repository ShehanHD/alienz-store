import { useEffect, useState } from 'react'
import { getCategories } from '../api/categories'
import type { Category } from '../types'

/** Categories flagged for navigation, in their admin-defined order. */
export function navbarCategories(all: readonly Category[]): Category[] {
  return all.filter((c) => c.show_in_navbar).sort((a, b) => a.sort_order - b.sort_order)
}

/** Loads the navigation categories once. If loading fails, the navigation has no category links. */
export function useNavbarCategories(): readonly Category[] {
  const [categories, setCategories] = useState<readonly Category[]>([])

  useEffect(() => {
    let active = true
    getCategories()
      .then((all) => {
        if (active) setCategories(navbarCategories(all))
      })
      .catch(() => {
        if (active) setCategories([])
      })
    return () => {
      active = false
    }
  }, [])

  return categories
}
