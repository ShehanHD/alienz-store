import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Cover, Product } from '../types'
import { makeImage, makeProduct } from '../test-fixtures'
import { useCoverSlides } from './useCoverSlides'

const mockGetCovers = vi.hoisted(() => vi.fn())
const mockGetProducts = vi.hoisted(() => vi.fn())
vi.mock('../api/covers', () => ({ getCovers: mockGetCovers }))
vi.mock('../api/products', () => ({ getProducts: mockGetProducts }))

const COVER: Cover = {
  id: 'c1', image_url: 'https://cdn.test/c1.webp', headline: 'New', link_path: '/shop', display_order: 0, created_at: '',
}
function pieces(count: number): Product[] {
  return Array.from({ length: count }, (_, i) =>
    makeProduct({ id: `p${i}`, slug: `s${i}`, name: `P${i}`, images: [makeImage({ url: `https://cdn.test/${i}.webp` })] }))
}
async function load() {
  const { result } = renderHook(() => useCoverSlides())
  expect(result.current.loading).toBe(true)
  await waitFor(() => expect(result.current.loading).toBe(false))
  return result.current.slides
}

beforeEach(() => {
  mockGetCovers.mockReset().mockResolvedValue([])
  mockGetProducts.mockReset().mockResolvedValue({ items: [], total: 0, page: 1, page_size: 12 })
})

it('uses the covers set in admin and does not ask for products', async () => {
  mockGetCovers.mockResolvedValue([COVER])
  expect(await load()).toEqual([{ id: 'c1', imageUrl: 'https://cdn.test/c1.webp', headline: 'New', to: '/shop' }])
  expect(mockGetProducts).not.toHaveBeenCalled()
})

it('falls back to up to five featured products that have an image', async () => {
  mockGetProducts.mockResolvedValue({ items: [makeProduct({ id: 'bare' }), ...pieces(6)], total: 7, page: 1, page_size: 12 })
  const slides = await load()
  expect(mockGetProducts).toHaveBeenCalledWith({ featured: true })
  expect(slides.map((s) => s.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4'])
  expect(slides[0]).toEqual({ id: 'p0', imageUrl: 'https://cdn.test/0.webp', headline: 'P0', to: '/shop/s0' })
})

it('falls back when the covers request fails', async () => {
  mockGetCovers.mockRejectedValue(new Error('offline'))
  mockGetProducts.mockResolvedValue({ items: pieces(1), total: 1, page: 1, page_size: 12 })
  expect(await load()).toHaveLength(1)
})

it('has no slides when both requests fail', async () => {
  mockGetCovers.mockRejectedValue(new Error('offline'))
  mockGetProducts.mockRejectedValue(new Error('offline'))
  expect(await load()).toEqual([])
})
