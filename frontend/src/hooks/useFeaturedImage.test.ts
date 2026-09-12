import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PaginatedResponse, Product } from '../types'
import { makeImage, makeProduct } from '../test-fixtures'
import { settle } from '../test-utils'
import { useFeaturedImage } from './useFeaturedImage'

const mockGetProducts = vi.hoisted(() => vi.fn())
vi.mock('../api/products', () => ({ getProducts: mockGetProducts }))

function page(items: Product[]): PaginatedResponse<Product> {
  return { items, total: items.length, page: 1, page_size: 1 }
}

beforeEach(() => {
  mockGetProducts.mockReset()
})

describe('useFeaturedImage', () => {
  it("returns the first featured product's primary image URL", async () => {
    mockGetProducts.mockResolvedValue(page([
      makeProduct({
        images: [
          makeImage({ id: 'i2', url: 'https://cdn.test/other.webp', sort_order: 0 }),
          makeImage({ id: 'i1', url: 'https://cdn.test/primary.webp', is_primary: true, sort_order: 1 }),
        ],
      }),
    ]))
    const { result } = renderHook(() => useFeaturedImage())
    await waitFor(() => expect(result.current).toBe('https://cdn.test/primary.webp'))
    expect(mockGetProducts).toHaveBeenCalledWith({ featured: true, page_size: 1 })
  })

  it('returns undefined when there is no featured product', async () => {
    mockGetProducts.mockResolvedValue(page([]))
    const { result } = renderHook(() => useFeaturedImage())
    await settle()
    expect(result.current).toBeUndefined()
  })

  it('returns undefined when the request fails', async () => {
    mockGetProducts.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useFeaturedImage())
    await settle()
    expect(result.current).toBeUndefined()
  })
})
