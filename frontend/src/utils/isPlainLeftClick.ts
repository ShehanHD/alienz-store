import type { MouseEvent } from 'react'

/** True for an unmodified primary-button click — the only click an in-app link takes over. */
export function isPlainLeftClick(e: MouseEvent<HTMLElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}
