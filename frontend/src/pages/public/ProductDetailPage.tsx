import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Accordion, AspectRatio, Chips, Container, EmptyState, Grid, Skeleton, Stack } from '@shehandon/vcs-ui'
import type { AccordionItem } from '@shehandon/vcs-ui'
import { getProduct, getProductFilters, getProducts } from '../../api/products'
import { PageHeader } from '../../components/brand/PageHeader'
import type { PageHeaderCrumb } from '../../components/brand/PageHeader'
import { SectionHeader } from '../../components/brand/SectionHeader'
import { ProductGallery } from '../../components/brand/ProductGallery'
import { ProductGrid } from '../../components/brand/ProductGrid'
import { ColorSwatches } from '../../components/brand/ColorSwatches'
import { EnquiryDrawer } from '../../components/brand/EnquiryDrawer'
import { WishlistButton } from '../../components/brand/WishlistButton'
import { ButtonLink } from '../../components/brand/ButtonLink'
import { formatPrice } from '../../components/brand/formatPrice'
import { Button } from '../../components/ui/Button'
import type { Product } from '../../types'
import styles from './ProductDetailPage.module.css'

/** "You may also like" shows this many pieces from the same category. */
const RELATED_LIMIT = 4

interface AttributeGroupProps {
  readonly label: string
  readonly values: readonly string[]
}

function AttributeGroup({ label, values }: AttributeGroupProps) {
  if (values.length === 0) return null
  return (
    <div role="group" aria-label={label} className={styles.attribute}>
      <span className={styles.label}>{label}</span>
      <Stack direction="row" wrap gap="2">
        {values.map((value) => (
          <span key={value} className={styles.attributeValue}>{value}</span>
        ))}
      </Stack>
    </div>
  )
}

function accordionItemsFor(product: Product): AccordionItem[] {
  const items: AccordionItem[] = []
  if (product.description) {
    items.push({ value: 'description', title: 'Description', content: <p className={styles.description}>{product.description}</p> })
  }
  if (product.category || product.models.length > 0 || product.accessory_styles.length > 0) {
    items.push({
      value: 'details',
      title: 'Details',
      content: (
        <Stack direction="column" gap="4">
          {product.category && <AttributeGroup label="Category" values={[product.category.name]} />}
          <AttributeGroup label="Models" values={product.models} />
          <AttributeGroup label="Style" values={product.accessory_styles} />
        </Stack>
      ),
    })
  }
  if (product.fits.length > 0 || product.materials.length > 0) {
    items.push({
      value: 'fit',
      title: 'Fit & Material',
      content: (
        <Stack direction="column" gap="4">
          <AttributeGroup label="Fits" values={product.fits} />
          <AttributeGroup label="Materials" values={product.materials} />
        </Stack>
      ),
    })
  }
  return items
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const location = useLocation()

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [colorHex, setColorHex] = useState<Readonly<Record<string, string>>>({})
  const [related, setRelated] = useState<readonly Product[]>([])
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [enquiryOpen, setEnquiryOpen] = useState(false)

  useEffect(() => {
    if (!slug) {
      setNotFound(true)
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setNotFound(false)
    setSelectedSize('')
    setSelectedColor('')
    // Back/Forward keeps this page mounted: don't reopen the drawer for another product.
    setEnquiryOpen(false)
    getProduct(slug)
      .then((result) => {
        if (!active) return
        setProduct(result)
        // A single size or colour is no choice: select it so the enquiry doesn't ask for it.
        if (result.sizes.length === 1) setSelectedSize(result.sizes[0])
        if (result.colors.length === 1) setSelectedColor(result.colors[0])
      })
      .catch(() => {
        if (active) setNotFound(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    let active = true
    getProductFilters()
      .then((filters) => {
        if (!active) return
        const map: Record<string, string> = {}
        for (const c of filters.colors) map[c.name] = c.hex
        setColorHex(map)
      })
      .catch(() => {
        // Swatches fall back to a neutral colour.
        if (active) setColorHex({})
      })
    return () => {
      active = false
    }
  }, [])

  const categorySlug = product?.category?.slug
  const productId = product?.id

  useEffect(() => {
    setRelated([])
    if (!categorySlug || !productId) return
    let active = true
    getProducts({ category: categorySlug, page_size: RELATED_LIMIT + 1 })
      .then((result) => {
        if (active) setRelated(result.items.filter((p) => p.id !== productId).slice(0, RELATED_LIMIT))
      })
      .catch(() => {
        if (active) setRelated([])
      })
    return () => {
      active = false
    }
  }, [categorySlug, productId])

  const handleBack = () => {
    if (location.key !== 'default') navigate(-1)
    else navigate('/shop')
  }

  if (loading) {
    return (
      <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
        <Grid columns={{ base: 1, md: 2 }} gap={{ base: '8', md: '12' }}>
          <AspectRatio ratio="3 / 4">
            <Skeleton variant="rect" animation="shimmer" className={styles.imageSkeleton} />
          </AspectRatio>
          <Stack direction="column" gap="4">
            <Skeleton variant="text" animation="shimmer" className={styles.titleSkeleton} />
            <Skeleton variant="text" animation="shimmer" className={styles.priceSkeleton} />
            <Skeleton variant="text" animation="shimmer" lines={3} />
          </Stack>
        </Grid>
      </Container>
    )
  }

  if (notFound || !product) {
    return (
      <Container size="md" padding={{ base: '4', md: '6' }} className={styles.page}>
        <EmptyState
          variant="no-results"
          title="Product not found."
          description="It may have been removed or renamed."
          action={<ButtonLink to="/shop">Back to the shop</ButtonLink>}
        />
      </Container>
    )
  }

  const crumbs: PageHeaderCrumb[] = [
    { label: 'Shop', to: '/shop' },
    ...(product.category ? [{ label: product.category.name, to: `/shop?category=${product.category.slug}` }] : []),
    { label: product.name },
  ]
  const swatches = product.colors.map((name) => ({ name, hex: colorHex[name] }))
  const accordionItems = accordionItemsFor(product)

  return (
    <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
      <Button
        variant="tertiary"
        leftIcon={<ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />}
        onClick={handleBack}
        className={styles.back}
      >
        Back
      </Button>

      <Grid columns={{ base: 1, md: 2 }} gap={{ base: '8', md: '12' }}>
        <ProductGallery key={product.id} images={product.images} productName={product.name} />

        <Stack direction="column" gap="6">
          <PageHeader title={product.name} crumbs={crumbs} />
          {/* Sits between the h1 and the Accordion's h3 triggers in the heading outline. */}
          <h2 className="visually-hidden">Product details</h2>
          <p className={styles.price}>{formatPrice(product.price)}</p>

          {product.colors.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>Colour</p>
              <ColorSwatches
                label="Colour"
                mode="single"
                deselectable={false}
                colors={swatches}
                value={selectedColor ? [selectedColor] : []}
                onChange={(value) => setSelectedColor(value[0] ?? '')}
              />
            </div>
          )}

          {product.sizes.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>Size</p>
              <Chips
                mode="single"
                aria-label="Size"
                options={[...product.sizes]}
                value={selectedSize ? [selectedSize] : []}
                onChange={(value) => setSelectedSize(value[0] ?? '')}
              />
            </div>
          )}

          <Stack direction="column" gap="4" align="start">
            <Button fullWidth aria-haspopup="dialog" onClick={() => setEnquiryOpen(true)}>
              Enquire about this piece
            </Button>
            <WishlistButton productId={product.id} productName={product.name} appearance="labelled" />
          </Stack>

          {accordionItems.length > 0 && <Accordion type="multiple" variant="separated" items={accordionItems} />}
        </Stack>
      </Grid>

      {related.length > 0 && (
        <section className={styles.related}>
          <SectionHeader title="You may also like" />
          <ProductGrid label="You may also like" products={related} />
        </section>
      )}

      <EnquiryDrawer
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        product={product}
        colors={swatches}
        initialSize={selectedSize}
        initialColor={selectedColor}
      />
    </Container>
  )
}
