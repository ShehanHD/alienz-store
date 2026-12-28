import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Chips, Drawer, Slider, Stack } from '@shehandon/vcs-ui'
import type { ProductFilterColor } from '../../api/products'
import type { Category } from '../../types'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import { Button } from '../ui/Button'
import { ColorSwatches } from './ColorSwatches'
import { EMPTY_FILTERS, PRICE_MAX, PRICE_MIN, PRICE_STEP, filtersToParams, parseShopFilters, sortSizes } from './shopFilters'
import type { ShopFilters } from './shopFilters'
import styles from './FilterDrawer.module.css'

interface Props {
  readonly open: boolean
  readonly onClose: () => void
  readonly categories: readonly Category[]
  readonly colors: readonly ProductFilterColor[]
  readonly sizes: readonly string[]
}

const formatEuro = (value: number) => `€${value}`

/** Shop filters in a right-hand drawer. Apply writes the URL; Clear empties it. */
export function FilterDrawer({ open, onClose, categories, colors, sizes }: Props) {
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState<ShopFilters>(EMPTY_FILTERS)
  const panelRef = useDrawerFocus(open)
  const fullScreen = useIsBelowMd()

  // Each time the drawer opens, start from the filters currently in the URL.
  useEffect(() => {
    if (open) setDraft(parseShopFilters(params))
  }, [open, params])

  const update = (patch: Partial<ShopFilters>) => setDraft((current) => ({ ...current, ...patch }))

  const apply = () => {
    setParams(filtersToParams(draft))
    onClose()
  }

  const clear = () => {
    setDraft(EMPTY_FILTERS)
    setParams({})
    onClose()
  }

  return (
    <Drawer
      ref={panelRef}
      open={open}
      onClose={onClose}
      title="Filters"
      side="right"
      fullScreen={fullScreen}
      footer={
        <Stack direction="row" justify="between" align="center" gap="4">
          <Button variant="tertiary" onClick={clear}>Clear</Button>
          <Button onClick={apply}>Apply</Button>
        </Stack>
      }
    >
      <Stack direction="column" gap="8">
        <div className={styles.section}>
          <p className={styles.label}>Category</p>
          <Chips
            mode="single"
            aria-label="Category"
            options={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
            value={[draft.category ?? '']}
            onChange={(value) => update({ category: value[0] || undefined })}
          />
        </div>

        <div className={styles.section}>
          <p className={styles.label}>Price</p>
          <Slider
            label="Min price"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={PRICE_STEP}
            value={draft.minPrice}
            showValue
            formatValue={formatEuro}
            onChange={(value) => setDraft((current) => ({ ...current, minPrice: Math.min(value, current.maxPrice) }))}
          />
          <Slider
            label="Max price"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={PRICE_STEP}
            value={draft.maxPrice}
            showValue
            formatValue={formatEuro}
            onChange={(value) => setDraft((current) => ({ ...current, maxPrice: Math.max(value, current.minPrice) }))}
          />
        </div>

        {colors.length > 0 && (
          <div className={styles.section}>
            <p className={styles.label}>Colour</p>
            <ColorSwatches label="Colour" colors={colors} value={draft.colors} onChange={(value) => update({ colors: value })} />
          </div>
        )}

        {sizes.length > 0 && (
          <div className={styles.section}>
            <p className={styles.label}>Size</p>
            <Chips
              mode="multiple"
              aria-label="Size"
              options={sortSizes(sizes)}
              value={[...draft.sizes]}
              onChange={(value) => update({ sizes: value })}
            />
          </div>
        )}
      </Stack>
    </Drawer>
  )
}
