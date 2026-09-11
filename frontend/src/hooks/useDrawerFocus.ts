import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Focus management for vcs-ui Drawer, which moves no focus itself. Pass the
 * returned ref to <Drawer ref>. On open, focus moves to the panel; on close,
 * it returns to whatever was focused before (normally the trigger button).
 */
export function useDrawerFocus(open: boolean): RefObject<HTMLDivElement> {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    // The panel mounts after this effect runs, so wait one frame for the ref.
    const frame = requestAnimationFrame(() => panelRef.current?.focus())
    return () => {
      cancelAnimationFrame(frame)
      // Restore focus asynchronously to handle backdrop clicks that may move focus.
      requestAnimationFrame(() => returnTo?.focus())
    }
  }, [open])

  return panelRef
}
