import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Chips, Drawer, NumberInput, Stack, Textarea } from '@shehandon/vcs-ui'
import { submitEnquiry } from '../../api/enquiries'
import { useAuth } from '../../hooks/useAuth'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import type { Product } from '../../types'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { ColorSwatches } from './ColorSwatches'
import type { SwatchColor } from './ColorSwatches'
import styles from './EnquiryDrawer.module.css'

interface Props {
  readonly open: boolean
  readonly onClose: () => void
  readonly product: Product
  /** The product's colours with their hex, in the product's order. */
  readonly colors: readonly SwatchColor[]
  readonly initialSize: string
  readonly initialColor: string
}

/** Enquiry form in a right-hand drawer, pre-filled with the size and colour chosen on the page. */
export function EnquiryDrawer({ open, onClose, product, colors, initialSize, initialColor }: Props) {
  const { user } = useAuth()
  const panelRef = useDrawerFocus(open)
  const fullScreen = useIsBelowMd()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [size, setSize] = useState(initialSize)
  const [color, setColor] = useState(initialColor)
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sentRef = useRef<HTMLParagraphElement>(null)

  // On success the form, with the focused Send button, unmounts; keep focus in the dialog.
  useEffect(() => {
    if (sent) sentRef.current?.focus()
  }, [sent])

  // Each time the drawer opens, start from the selection made on the page.
  useEffect(() => {
    if (!open) return
    setSize(initialSize)
    setColor(initialColor)
    setQuantity(1)
    setMessage('')
    setError(null)
    setSent(false)
  }, [open, initialSize, initialColor])

  const handleSubmit = async (e: FormEvent<HTMLElement>) => {
    e.preventDefault()
    if (!size && product.sizes.length > 0) {
      setError('Please select a size.')
      return
    }
    if (!color && product.colors.length > 0) {
      setError('Please select a colour.')
      return
    }
    setSending(true)
    setError(null)
    try {
      await submitEnquiry({
        name: user ? `${user.first_name} ${user.last_name}`.trim() : name,
        email: user ? user.email : email,
        phone: user ? user.phone || phone : phone,
        size,
        color,
        quantity,
        message,
        product_id: product.id,
      })
      setSent(true)
    } catch {
      setError('Failed to send enquiry. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Drawer ref={panelRef} open={open} onClose={onClose} title="Enquire" side="right" fullScreen={fullScreen}>
      {sent ? (
        <Stack direction="column" gap="6" className={styles.sent}>
          <p ref={sentRef} tabIndex={-1} className={styles.sentMessage} role="status">Enquiry sent! We&apos;ll be in touch.</p>
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </Stack>
      ) : (
        <Stack as="form" direction="column" gap="6" aria-label="Enquiry" onSubmit={(e) => void handleSubmit(e)}>
          <p className={styles.product}>{product.name}</p>

          {!user && (
            <>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </>
          )}

          {/* Guests always type a phone; a signed-in customer only when their profile has none. */}
          {(!user || !user.phone) && (
            <Input label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          )}

          {product.sizes.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>
                Size <span className={styles.required} aria-hidden="true">*</span>
              </p>
              <Chips
                mode="single"
                aria-label="Size"
                options={[...product.sizes]}
                value={size ? [size] : []}
                onChange={(value) => setSize(value[0] ?? '')}
              />
            </div>
          )}

          {product.colors.length > 0 && (
            <div className={styles.field}>
              <p className={styles.label}>
                Colour <span className={styles.required} aria-hidden="true">*</span>
              </p>
              <ColorSwatches
                label="Colour"
                mode="single"
                deselectable={false}
                colors={colors}
                value={color ? [color] : []}
                onChange={(value) => setColor(value[0] ?? '')}
              />
            </div>
          )}

          <div className={styles.field}>
            <p className={styles.label}>Quantity</p>
            <NumberInput layout="flanking" min={1} value={quantity} onChange={setQuantity} aria-label="Quantity" />
          </div>

          <Textarea
            label="Message"
            helperText="Optional"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Any additional details…"
          />

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <Button type="submit" loading={sending} fullWidth>
            Send Enquiry
          </Button>
        </Stack>
      )}
    </Drawer>
  )
}
