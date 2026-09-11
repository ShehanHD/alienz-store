import type { Product, ProductImage } from './types'

export function makeImage(overrides: Partial<ProductImage> = {}): ProductImage {
  return {
    id: 'img-1',
    product_id: 'p1',
    url: 'https://cdn.test/p1-1.webp',
    thumbnail_url: 'https://cdn.test/p1-1-thumb.webp',
    is_primary: false,
    sort_order: 0,
    ...overrides,
  }
}

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Blue Dress',
    slug: 'blue-dress',
    description: '',
    price: 49,
    category_id: null,
    category_ids: [],
    sizes: [],
    colors: [],
    models: [],
    fits: [],
    materials: [],
    accessory_styles: [],
    is_active: true,
    is_featured: false,
    images: [],
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

/** `count` products with ids p1…pN, slugs piece-1…piece-N and names "Piece 1"…"Piece N". */
export function makeProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, i) =>
    makeProduct({ id: `p${i + 1}`, slug: `piece-${i + 1}`, name: `Piece ${i + 1}` }),
  )
}
