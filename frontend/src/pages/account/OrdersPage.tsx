import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyState, Skeleton } from '@shehandon/vcs-ui'
import { getMyEnquiries } from '../../api/enquiries'
import { ButtonLink } from '../../components/brand/ButtonLink'
import type { Enquiry } from '../../types'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from './enquiryDisplay'
import styles from './OrdersPage.module.css'

const LIST_LABEL = 'Your enquiries'
const SKELETON_COUNT = 3

/** The customer's enquiries (first page of 20), newest first. Route: /account/orders. */
export function OrdersPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getMyEnquiries()
      .then((data) => {
        if (active) setEnquiries(data.items)
      })
      .catch(() => {
        if (active) setError('Failed to load enquiries. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <h2 className="visually-hidden">Enquiries</h2>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {loading && (
        <ul role="list" aria-label={LIST_LABEL} aria-busy="true" className={styles.list}>
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <li key={i}>
              <EnquiryCardSkeleton />
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && enquiries.length === 0 && (
        <EmptyState
          title="No enquiries yet"
          description="When you enquire about a piece, it appears here."
          action={<ButtonLink to="/shop">Explore the collection</ButtonLink>}
        />
      )}
      {!loading && enquiries.length > 0 && (
        // role="list": Safari/VoiceOver drops list semantics from a list-style: none list.
        <ul role="list" aria-label={LIST_LABEL} className={styles.list}>
          {enquiries.map((enquiry) => (
            <li key={enquiry.id}>
              <EnquiryCard enquiry={enquiry} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function EnquiryCard({ enquiry }: { readonly enquiry: Enquiry }) {
  const status = ENQUIRY_STATUS_DISPLAY[enquiry.status]
  const productPath = enquiry.product_name && enquiry.product_slug ? `/shop/${enquiry.product_slug}` : null

  return (
    <Card padding="md">
      <div className={styles.row}>
        <div className={styles.thumb}>
          {enquiry.product_thumbnail_url ? (
            <img src={enquiry.product_thumbnail_url} alt="" className={styles.image} />
          ) : (
            <span className={styles.placeholder} aria-hidden="true" />
          )}
        </div>
        <div className={styles.body}>
          <div className={styles.header}>
            <h3 className={styles.name}>
              {productPath ? (
                <Link to={productPath} className={styles.productLink}>
                  {enquiry.product_name}
                </Link>
              ) : (
                'General enquiry'
              )}
            </h3>
            <Badge variant="subtle" color={status.color}>
              {status.label}
            </Badge>
          </div>
          <dl className={styles.details}>
            <div>
              <dt className={styles.term}>Date</dt>
              <dd className={styles.value}>{formatEnquiryDate(enquiry.created_at)}</dd>
            </div>
            {enquiry.size && (
              <div>
                <dt className={styles.term}>Size</dt>
                <dd className={styles.value}>{enquiry.size}</dd>
              </div>
            )}
            {enquiry.color && (
              <div>
                <dt className={styles.term}>Colour</dt>
                <dd className={styles.value}>{enquiry.color}</dd>
              </div>
            )}
            <div>
              <dt className={styles.term}>Quantity</dt>
              <dd className={styles.value}>{enquiry.quantity}</dd>
            </div>
          </dl>
          {enquiry.message && <p className={styles.message}>{enquiry.message}</p>}
          {enquiry.status === 'rejected' && enquiry.rejection_reason && (
            <p className={styles.reason}>Reason: {enquiry.rejection_reason}</p>
          )}
        </div>
      </div>
    </Card>
  )
}

/** Loading placeholder with the card's footprint. */
function EnquiryCardSkeleton() {
  return (
    <Card padding="md" aria-hidden="true">
      <div className={styles.row}>
        <div className={styles.thumb}>
          <Skeleton variant="rect" animation="shimmer" className={styles.fill} />
        </div>
        <div className={styles.body}>
          <Skeleton variant="text" animation="shimmer" lines={3} />
        </div>
      </div>
    </Card>
  )
}
