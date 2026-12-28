import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { recordPageView } from '../api/traffic'
import { useAuth } from './useAuth'

/** Matches the API's own limit; a longer referrer would be rejected. */
const REFERRER_MAX = 2000

/** Counts each public page a shopper opens (no cookies). Staff are not counted. */
export function usePageViews(): void {
  const { pathname } = useLocation()
  const { user, isLoading } = useAuth()
  const isStaff = user !== null && user.role !== 'client'
  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    // Wait for the session to restore, or staff would be counted on every reload.
    if (isLoading || isStaff || lastPath.current === pathname) return
    // document.referrer never changes inside the app, so it only describes the first page.
    const referrer = lastPath.current === null ? document.referrer.slice(0, REFERRER_MAX) || null : null
    lastPath.current = pathname
    recordPageView(pathname, referrer).catch(() => {
      // Statistics must never get in a shopper's way: a lost view is just not counted.
    })
  }, [pathname, isLoading, isStaff])
}
