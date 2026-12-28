import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { Container, EmptyState, Pagination, Stack } from '@shehandon/vcs-ui'
import { getProductFilters, getProducts } from '../../api/products'
import type { ProductFilterColor } from '../../api/products'
import { getCategories } from '../../api/categories'
import { PageHeader } from './PageHeader'
import { ProductGrid } from './ProductGrid'
import { FilterDrawer } from './FilterDrawer'
import {
  countActiveFilters,
  filtersToParams,
  filtersToQuery,
  parsePage,
  parseShopFilters,
} from './shopFilters'
import { Button } from '../ui/Button'
import type { Category, PaginatedResponse, Product } from '../../types'
import styles from './ProductCatalog.module.css'

const PAGE_SIZE = 12

function countLabel(total: number): string {
  return total === 1 ? '1 piece' : `${total} pieces`
}

interface Props {
  /** Page heading when no category is selected. */
  readonly title: string
}

/** The product catalog: heading, count, filters, grid and pagination, all driven by the URL's parameters. */
export function ProductCatalog({ title }: Props) {
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<readonly Category[]>([])
  const [colors, setColors] = useState<readonly ProductFilterColor[]>([])
  const [sizes, setSizes] = useState<readonly string[]>([])
  const [filterOpen, setFilterOpen] = useState(false)

  const query = params.toString()
  const filters = parseShopFilters(params)
  const page = parsePage(params)
  const activeCount = countActiveFilters(filters)
  const category = filters.category ? categories.find((c) => c.slug === filters.category) : undefined
  // Once categories have loaded, a slug that matches none is shown as received.
  const unknownSlug = filters.category && categories.length > 0 && !category ? filters.category : undefined
  const crumbLabel = category?.name ?? unknownSlug ?? (filters.search ? 'Search' : undefined)
  const heading = filters.search ? `Results for “${filters.search}”` : category?.name ?? title

  useEffect(() => {
    let active = true
    // Filter options are optional: without them the drawer offers category and price only.
    getCategories()
      .then((result) => {
        if (active) setCategories(result)
      })
      .catch(() => {
        if (active) setCategories([])
      })
    getProductFilters()
      .then((result) => {
        if (!active) return
        setColors(result.colors)
        setSizes(result.sizes)
      })
      .catch(() => {
        if (!active) return
        setColors([])
        setSizes([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const current = new URLSearchParams(query)
    setLoading(true)
    setError(null)
    getProducts({ page: parsePage(current), page_size: PAGE_SIZE, ...filtersToQuery(parseShopFilters(current)) })
      .then((result) => {
        if (active) setData(result)
      })
      .catch(() => {
        if (active) setError('Failed to load products. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [query])

  // An out-of-range page (e.g. a stale bookmark, or the last item on a page just
  // being deleted) comes back empty even though other pages have items: send the
  // user to the last real page instead of trapping them on an empty one. Only a
  // response for the page in the URL counts, never a stale one for another page.
  useEffect(() => {
    if (loading || error || !data) return
    const current = new URLSearchParams(query)
    const currentPage = parsePage(current)
    const lastPage = Math.max(1, Math.ceil(data.total / data.page_size))
    if (data.page === currentPage && data.total > 0 && data.items.length === 0 && currentPage > lastPage) {
      const next = filtersToParams(parseShopFilters(current))
      if (lastPage > 1) next.page = String(lastPage)
      setParams(next, { replace: true })
    }
  }, [data, loading, error, query, setParams])

  const hasResults = !loading && !error && data !== null && data.items.length > 0
  const searchHint = filters.search ? 'Try another word, or a shorter one.' : undefined
  const emptyHint = activeCount > 0 ? 'Try removing a filter or two.' : searchHint
  const isEmpty = !loading && !error && data !== null && data.items.length === 0

  return (
    <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
      <PageHeader
        title={heading}
        crumbs={crumbLabel ? [{ label: 'Shop', to: '/shop' }, { label: crumbLabel }] : undefined}
      />

      <div className={styles.toolbar}>
        <p className={styles.count} aria-live="polite">
          {!loading && !error && data ? countLabel(data.total) : ''}
        </p>
        <Button
          variant="secondary"
          aria-haspopup="dialog"
          leftIcon={<SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />}
          onClick={() => setFilterOpen(true)}
        >
          {activeCount > 0 ? `Filter (${activeCount})` : 'Filter'}
        </Button>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {/* The page goes h1 → product card h3s; this keeps the heading outline unbroken. */}
      <h2 className="visually-hidden">Products</h2>

      {loading && !error && <ProductGrid label="Products" products={[]} loading />}

      {isEmpty && (
        <EmptyState
          variant="no-results"
          title="No pieces match"
          description={emptyHint}
          action={
            emptyHint ? (
              <Button variant="secondary" onClick={() => setParams({})}>
                {filters.search ? 'Show everything' : 'Clear filters'}
              </Button>
            ) : undefined
          }
        />
      )}

      {hasResults && data && <ProductGrid label="Products" products={data.items} />}

      {!loading && !error && data && data.total > data.page_size && (
        <Stack direction="row" justify="center" className={styles.pagination}>
          <Pagination
            page={page}
            totalPages={Math.ceil(data.total / data.page_size)}
            onChange={(next) => {
              const nextParams = filtersToParams(filters)
              if (next > 1) nextParams.page = String(next)
              setParams(nextParams)
            }}
          />
        </Stack>
      )}

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        categories={categories}
        colors={colors}
        sizes={sizes}
      />
    </Container>
  )
}
