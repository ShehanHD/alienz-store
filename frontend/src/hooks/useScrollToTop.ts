import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * Opens every new page at the top: React Router keeps the previous page's scroll position.
 * Back and Forward are left to the browser, which returns to where the visitor was.
 */
export function useScrollToTop(): void {
  const { pathname, search } = useLocation()
  const navigationType = useNavigationType()
  const shown = useRef({ pathname, search })

  // Before paint, so the new page never flashes at the old position.
  useLayoutEffect(() => {
    const previous = shown.current
    if (previous.pathname === pathname && previous.search === search) return
    shown.current = { pathname, search }
    if (navigationType === 'POP') return
    // HomePage scrolls to its products itself when only the page or filters change.
    if (pathname === '/' && previous.pathname === '/') return
    window.scrollTo(0, 0)
  }, [pathname, search, navigationType])
}
