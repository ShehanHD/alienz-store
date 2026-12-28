import { z } from 'zod'

export const PRICE_MIN = 0
export const PRICE_MAX = 1000
export const PRICE_STEP = 10

export const SEARCH_MAX = 100

export interface ShopFilters {
  readonly category?: string
  readonly search?: string
  readonly minPrice: number
  readonly maxPrice: number
  readonly colors: readonly string[]
  readonly sizes: readonly string[]
}

export const EMPTY_FILTERS: ShopFilters = { minPrice: PRICE_MIN, maxPrice: PRICE_MAX, colors: [], sizes: [] }

const priceParam = (fallback: number) => z.coerce.number().finite().min(PRICE_MIN).max(PRICE_MAX).catch(fallback)

const listParam = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()).filter(Boolean))
  .catch([])

/** The shop's URL parameters. URL input is external, so every value is validated;
    anything invalid falls back to "no filter" (or page 1). */
const ShopParamsSchema = z.object({
  category: z.string().min(1).optional().catch(undefined),
  search: z.string().trim().min(1).max(SEARCH_MAX).optional().catch(undefined),
  min_price: priceParam(PRICE_MIN),
  max_price: priceParam(PRICE_MAX),
  color: listParam,
  size: listParam,
  page: z.coerce.number().int().min(1).catch(1),
})

const LIST_KEYS = ['color', 'size'] as const

function readParams(params: URLSearchParams) {
  const raw: Record<string, string> = Object.fromEntries(params)
  // Repeated list keys (?size=S&size=M) mean the same as the comma form the app writes.
  for (const key of LIST_KEYS) {
    const values = params.getAll(key)
    if (values.length > 1) raw[key] = values.join(',')
  }
  return ShopParamsSchema.parse(raw)
}

export function parseShopFilters(params: URLSearchParams): ShopFilters {
  const p = readParams(params)
  // A hand-edited URL can invert the range; keep the range it describes.
  const minPrice = Math.min(p.min_price, p.max_price)
  const maxPrice = Math.max(p.min_price, p.max_price)
  return { category: p.category, search: p.search, minPrice, maxPrice, colors: p.color, sizes: p.size }
}

export function parsePage(params: URLSearchParams): number {
  return readParams(params).page
}

/** Filters → URL parameters. Defaults are omitted and `page` is dropped (new filters start at page 1). */
export function filtersToParams(filters: ShopFilters): Record<string, string> {
  const next: Record<string, string> = {}
  if (filters.category) next.category = filters.category
  if (filters.search) next.search = filters.search
  if (filters.minPrice > PRICE_MIN) next.min_price = String(filters.minPrice)
  if (filters.maxPrice < PRICE_MAX) next.max_price = String(filters.maxPrice)
  if (filters.colors.length > 0) next.color = filters.colors.join(',')
  if (filters.sizes.length > 0) next.size = filters.sizes.join(',')
  return next
}

const SIZE_RANK: readonly string[] = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL']

function sizeRank(size: string): number {
  const rank = SIZE_RANK.indexOf(size.toUpperCase())
  return rank === -1 ? SIZE_RANK.length : rank
}

/** Sizes in wearing order (XXS … XXL, case-insensitive); unknown sizes follow in their original order. */
export function sortSizes(sizes: readonly string[]): string[] {
  // Array.prototype.sort is stable, so equal ranks (all unknown sizes) keep their order.
  return [...sizes].sort((a, b) => sizeRank(a) - sizeRank(b))
}

/** Category, price range, colours and sizes each count once (the Filter button's badge). A search is not a filter. */
export function countActiveFilters(filters: ShopFilters): number {
  return [
    Boolean(filters.category),
    filters.minPrice > PRICE_MIN || filters.maxPrice < PRICE_MAX,
    filters.colors.length > 0,
    filters.sizes.length > 0,
  ].filter(Boolean).length
}

export interface ProductFilterQuery {
  readonly category?: string
  readonly search?: string
  readonly min_price?: number
  readonly max_price?: number
  readonly color?: string
  readonly size?: string
}

/** Filters → getProducts parameters; defaults are left undefined. */
export function filtersToQuery(filters: ShopFilters): ProductFilterQuery {
  return {
    category: filters.category,
    search: filters.search,
    min_price: filters.minPrice > PRICE_MIN ? filters.minPrice : undefined,
    max_price: filters.maxPrice < PRICE_MAX ? filters.maxPrice : undefined,
    color: filters.colors.length > 0 ? filters.colors.join(',') : undefined,
    size: filters.sizes.length > 0 ? filters.sizes.join(',') : undefined,
  }
}
