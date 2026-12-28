import { useCallback, useSyncExternalStore } from 'react'

/** Below vcs-ui's md breakpoint (768px). */
export const BELOW_MD_QUERY = '(max-width: 767.98px)'

function canMatch(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

/** Live result of a CSS media query; false where matchMedia is unavailable (e.g. jsdom). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!canMatch()) return () => undefined
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  const getSnapshot = () => canMatch() && window.matchMedia(query).matches
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

/** True below md, where drawers go full screen (spec §3.7). */
export function useIsBelowMd(): boolean {
  return useMediaQuery(BELOW_MD_QUERY)
}
