import { applySkin } from '@shehandon/vcs-ui'

/** Espresso. vcs-ui derives primary buttons, focus rings and hover shades from it. */
export const BRAND_ACCENT = '#1A1714'

/** Ivory. vcs-ui would pick #ffffff for an accent this dark; the brand uses ivory. */
export const BRAND_ACCENT_FG = '#F4F1EA'

/**
 * Applies The Alienz "Atelier Ivory" base skin. Colour, font and radius
 * tokens live in theme.css; this sets the skin attributes and the accent.
 */
export function applyBrandTheme(target: HTMLElement = document.documentElement): void {
  applySkin({ skin: 'gilded', mode: 'light', density: 'comfy', accent: BRAND_ACCENT }, target)
  // applySkin writes --accent-fg inline, so this must run after it to win.
  target.style.setProperty('--accent-fg', BRAND_ACCENT_FG)
}
