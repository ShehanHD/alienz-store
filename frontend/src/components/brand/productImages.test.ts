import { describe, it, expect } from 'vitest'
import { makeImage } from '../../test-fixtures'
import { orderedImages, primaryImage, secondaryImage } from './productImages'

const a = makeImage({ id: 'a', sort_order: 2 })
const b = makeImage({ id: 'b', sort_order: 0 })
const c = makeImage({ id: 'c', sort_order: 1, is_primary: true })

describe('productImages', () => {
  it('primaryImage prefers the image flagged as primary', () => {
    expect(primaryImage([a, b, c])?.id).toBe('c')
  })

  it('primaryImage falls back to the lowest sort_order', () => {
    expect(primaryImage([a, b])?.id).toBe('b')
  })

  it('primaryImage is undefined without images', () => {
    expect(primaryImage([])).toBeUndefined()
  })

  it('secondaryImage is the next image by sort_order that is not the primary', () => {
    expect(secondaryImage([a, b, c])?.id).toBe('b')
    expect(secondaryImage([c])).toBeUndefined()
  })

  it('orderedImages puts the primary first, then sort_order', () => {
    expect(orderedImages([a, b, c]).map((i) => i.id)).toEqual(['c', 'b', 'a'])
  })
})
