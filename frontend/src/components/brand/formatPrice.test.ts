import { describe, it, expect } from 'vitest'
import { formatPrice } from './formatPrice'

describe('formatPrice', () => {
  it('formats euros with two decimals', () => {
    expect(formatPrice(49)).toBe('€49.00')
    expect(formatPrice(1234.5)).toBe('€1234.50')
  })
})
