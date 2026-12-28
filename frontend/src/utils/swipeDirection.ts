/** Horizontal travel (px) that counts as a swipe rather than a tap. */
const SWIPE_THRESHOLD = 40

export interface TouchPoint {
  readonly x: number
  readonly y: number
}

/** 1 for a left swipe (next), -1 for a right swipe (previous), 0 for a tap or a vertical scroll. */
export function swipeDirection(start: TouchPoint, end: TouchPoint): -1 | 0 | 1 {
  const dx = end.x - start.x
  const dy = end.y - start.y
  // Mostly vertical travel is a page scroll, not a swipe.
  if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) <= Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}
