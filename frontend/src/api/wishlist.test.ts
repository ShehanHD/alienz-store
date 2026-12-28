import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addToWishlist, getWishlist, removeFromWishlist } from './wishlist'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn() }))
vi.mock('./client', () => ({ getApiClient: () => api }))

const PRODUCT_ID = '00000000-0000-0000-0000-0000000000a1'
const USER_ID = '00000000-0000-0000-0000-0000000000d1'

/** A GET /account/wishlist response in the backend's shape (api/routers/wishlist.py, _wishlist_item). */
const RESPONSE = [
  {
    id: '00000000-0000-0000-0000-0000000000c1',
    product_id: PRODUCT_ID,
    name: 'Silk Blouse',
    slug: 'silk-blouse',
    price: 69.99,
    primary_thumbnail: 'https://cdn.test/1-thumb.webp',
    user_id: USER_ID,
    created_at: '2026-03-05T12:00:00+00:00',
    product: {
      id: PRODUCT_ID,
      name: 'Silk Blouse',
      slug: 'silk-blouse',
      description: '',
      price: 69.99,
      sizes: ['S'],
      colors: [],
      models: [],
      fits: [],
      materials: [],
      accessory_styles: [],
      is_active: true,
      is_featured: false,
      category_id: null,
      category_ids: [],
      category_name: null,
      created_at: '2026-03-01T12:00:00+00:00',
      updated_at: '2026-03-01T12:00:00+00:00',
      images: [
        { id: 'i1', product_id: PRODUCT_ID, url: 'https://cdn.test/1.webp', thumbnail_url: 'https://cdn.test/1-thumb.webp', is_primary: true, sort_order: 0 },
        { id: 'i2', product_id: PRODUCT_ID, url: 'https://cdn.test/2.webp', thumbnail_url: 'https://cdn.test/2-thumb.webp', is_primary: false, sort_order: 1 },
      ],
    },
  },
]

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
  api.delete.mockReset()
})

describe('wishlist API', () => {
  it('adds a product with POST /account/wishlist/{id} and no body', async () => {
    api.post.mockResolvedValue({ status: 201, data: { id: 'w1', product_id: PRODUCT_ID } })
    await addToWishlist(PRODUCT_ID)
    expect(api.post).toHaveBeenCalledWith(`/account/wishlist/${PRODUCT_ID}`)
  })

  it('removes a product with DELETE /account/wishlist/{id}', async () => {
    api.delete.mockResolvedValue({ status: 204, data: '' })
    await removeFromWishlist(PRODUCT_ID)
    expect(api.delete).toHaveBeenCalledWith(`/account/wishlist/${PRODUCT_ID}`)
  })

  it('parses the list with each saved product', async () => {
    api.get.mockResolvedValue({ data: RESPONSE })
    const [item] = await getWishlist()
    expect(api.get).toHaveBeenCalledWith('/account/wishlist')
    expect(item.product_id).toBe(PRODUCT_ID)
    expect(item.user_id).toBe(USER_ID)
    expect(item.created_at).toBe('2026-03-05T12:00:00+00:00')
    expect(item.product?.name).toBe('Silk Blouse')
    expect(item.product?.images.map((image) => image.is_primary)).toEqual([true, false])
  })
})
