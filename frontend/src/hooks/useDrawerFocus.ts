import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Focus management for vcs-ui Drawer. The Drawer tries to focus its panel on
 * open but misses (the panel mounts a commit later), and its own refocus on
 * close is undone by a backdrop click's mousedown. Pass the returned ref to
 * <Drawer ref>. On open, focus moves to the panel; on close, it returns to
 * whatever was focused before (normally the trigger button).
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
      // The backdrop calls onClose on mousedown; the browser's default mousedown
      // action then moves focus to <body>. Returning focus one frame later lands
      // after that event, so a backdrop click restores focus like Esc and Close do.
      requestAnimationFrame(() => returnTo?.focus())
    }
  }, [open])

  return panelRef
}
