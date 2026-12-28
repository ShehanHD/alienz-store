import { describe, it, expect } from 'vitest'
import { applyBrandTheme, BRAND_ACCENT_FG } from './applyBrandTheme'

describe('applyBrandTheme', () => {
  it('applies the gilded skin in light mode with comfy density', () => {
    const el = document.createElement('div')
    applyBrandTheme(el)
    expect(el.getAttribute('data-skin')).toBe('gilded')
    expect(el.getAttribute('data-mode')).toBe('light')
    expect(el.getAttribute('data-density')).toBe('comfy')
  })

  it('sets the espresso accent (hsl 30 13% 9%)', () => {
    const el = document.createElement('div')
    applyBrandTheme(el)
    expect(el.style.getPropertyValue('--accent-h')).toBe('30')
    expect(el.style.getPropertyValue('--accent-s')).toBe('13%')
    expect(el.style.getPropertyValue('--accent-l')).toBe('9%')
  })

  it('uses ivory, not white, as the accent foreground', () => {
    const el = document.createElement('div')
    applyBrandTheme(el)
    expect(el.style.getPropertyValue('--accent-fg')).toBe(BRAND_ACCENT_FG)
  })

  it('defaults to the document root', () => {
    applyBrandTheme()
    expect(document.documentElement.getAttribute('data-skin')).toBe('gilded')
  })
})
