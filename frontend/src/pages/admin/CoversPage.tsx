import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { Box, FileUpload, Stack, useToast } from '@shehandon/vcs-ui'
import {
  createCover,
  deleteCover,
  getCovers,
  reorderCovers,
  updateCover,
  uploadCoverImage,
} from '../../api/covers'
import type { CoverPayload } from '../../api/covers'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { PageLoader } from '../../components/ui/PageLoader'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useDragSort } from '../../hooks/useDragSort'
import type { Cover } from '../../types'
import { compressImage } from '../../utils/compressImage'
import styles from './CoversPage.module.css'

const ORDER_STEP = 10
const HEADLINE_MAX = 120
/** Covers span the page, so they are kept wider than product images. The API caps at the same width. */
const COVER_MAX_WIDTH = 2400
const ICON = { size: 14, strokeWidth: 1.5, 'aria-hidden': true } as const

interface CoverForm {
  /** Null while adding a new cover. */
  readonly id: string | null
  readonly image_url: string | null
  readonly headline: string
  readonly link_path: string
  readonly display_order: number
}

function linkError(link: string): string | undefined {
  // "//host" and "/\host" lead to other sites.
  return link === '' || /^\/(?![/\\])/.test(link) ? undefined : 'Use a page on this site, such as /shop'
}

export function CoversPage() {
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState<CoverForm | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const { toast } = useToast()
  const confirm = useConfirm()

  const { items: covers, sync, draggingId, onDragStart, onDragOver, onDragEnd } = useDragSort<Cover>(
    [],
    (reordered) => void saveOrder(reordered),
  )

  const load = useCallback(() => {
    setLoading(true)
    setLoadError(null)
    getCovers()
      .then(sync)
      .catch(() => setLoadError('Failed to load covers. Please try again.'))
      .finally(() => setLoading(false))
  }, [sync])

  useEffect(() => {
    load()
  }, [load])

  async function saveOrder(reordered: readonly Cover[]) {
    const ordered = reordered.map((c, i) => ({ ...c, display_order: i * ORDER_STEP }))
    sync(ordered)
    try {
      await reorderCovers(ordered.map(({ id, display_order }) => ({ id, display_order })))
    } catch {
      toast({ title: 'Failed to save the new order. Please try again.', variant: 'danger' })
      load()
    }
  }

  function openForm(cover?: Cover) {
    const lastOrder = covers[covers.length - 1]?.display_order ?? -ORDER_STEP
    setFormError(null)
    setForm({
      id: cover?.id ?? null,
      image_url: cover?.image_url ?? null,
      headline: cover?.headline ?? '',
      link_path: cover?.link_path ?? '',
      display_order: cover?.display_order ?? lastOrder + ORDER_STEP,
    })
  }

  function closeForm() {
    // An upload in flight belongs to this form; it must not land in the next one opened.
    if (!uploading) setForm(null)
  }

  async function handleImageChange(files: File[]) {
    const file = files[0]
    if (!file) return
    setUploading(true)
    setFormError(null)
    try {
      const url = await uploadCoverImage(await compressImage(file, COVER_MAX_WIDTH))
      setForm((f) => f && { ...f, image_url: url })
    } catch {
      toast({ title: 'Failed to upload image. Please try again.', variant: 'danger' })
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    const link = form.link_path.trim()
    if (linkError(link)) return
    if (!form.image_url) {
      setFormError('Upload an image first.')
      return
    }
    const payload: CoverPayload = {
      image_url: form.image_url,
      headline: form.headline.trim() || null,
      link_path: link || null,
      display_order: form.display_order,
    }
    setSubmitting(true)
    try {
      if (form.id) {
        const updated = await updateCover(form.id, payload)
        sync(covers.map((c) => (c.id === updated.id ? updated : c)))
        toast({ title: 'Cover updated.', variant: 'success' })
      } else {
        const created = await createCover(payload)
        sync([...covers, created])
        toast({ title: 'Cover added.', variant: 'success' })
      }
      setForm(null)
    } catch {
      toast({ title: 'Failed to save cover. Please try again.', variant: 'danger' })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    const ok = await confirm('Delete this cover?', { title: 'Delete Cover', confirmLabel: 'Delete', variant: 'danger' })
    if (!ok) return
    try {
      await deleteCover(id)
      sync(covers.filter((c) => c.id !== id))
      toast({ title: 'Cover deleted.', variant: 'success' })
    } catch {
      toast({ title: 'Failed to delete cover. Please try again.', variant: 'danger' })
    }
  }

  if (loading) return <PageLoader />
  if (loadError) return <p role="alert" className={styles.error}>{loadError}</p>

  return (
    <Box px={{ base: '4', md: '8' }} py={{ base: '6', md: '12' }}>
      <Stack direction="row" align="center" justify="between" wrap gap="4" className={styles.pageHeader}>
        <h1 className={styles.title}>Covers</h1>
        <Button onClick={() => openForm()}>
          <Plus size={13} strokeWidth={1.5} aria-hidden="true" /> Add Cover
        </Button>
      </Stack>
      <p className={styles.hint}>
        Shown at the top of the home page, in this order. Drag to reorder. With no covers, featured products are shown instead.
      </p>

      {covers.length === 0 ? (
        <p className={styles.hint}>No covers yet.</p>
      ) : (
        <ul className={styles.list} aria-label="Covers">
          {covers.map((c, index) => {
            const name = c.headline ?? `cover ${index + 1}`
            return (
              <li
                key={c.id}
                className={`${styles.row} ${draggingId === c.id ? styles.rowDragging : ''}`}
                draggable
                onDragStart={() => onDragStart(index)}
                onDragOver={(e) => onDragOver(e, index)}
                onDragEnd={onDragEnd}
              >
                <GripVertical {...ICON} className={styles.grip} />
                <img src={c.image_url} alt="" draggable={false} className={styles.thumb} />
                <div className={styles.details}>
                  <p>{c.headline ?? 'No headline'}</p>
                  <p className={styles.link}>{c.link_path ?? 'No link'}</p>
                </div>
                <Button variant="secondary" shape="square" size="sm" aria-label={`Edit ${name}`} onClick={() => openForm(c)}>
                  <Pencil {...ICON} />
                </Button>
                <Button variant="danger" shape="square" size="sm" aria-label={`Delete ${name}`} onClick={() => void handleDelete(c.id)}>
                  <Trash2 {...ICON} />
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={form !== null} onClose={closeForm} title={form?.id ? 'Edit Cover' : 'Add Cover'}>
        {form && (
          <Stack as="form" direction="column" gap="6" onSubmit={(e: FormEvent) => void handleSubmit(e)}>
            <Stack direction="column" gap="3">
              {form.image_url && <img src={form.image_url} alt="Cover preview" className={styles.preview} />}
              {/* Remounts after each upload to clear its own file list; the preview above replaces it. */}
              <FileUpload
                key={form.image_url}
                variant="button"
                accept="image/jpeg,image/png,image/webp"
                label={uploading ? 'Uploading…' : form.image_url ? 'Change image' : 'Upload image'}
                disabled={uploading}
                onChange={(files) => void handleImageChange(files)}
              />
              <p className={styles.hint}>Best: a landscape photo at least 2400px wide. Phones show the middle of it.</p>
              {formError && <p role="alert" className={styles.error}>{formError}</p>}
            </Stack>
            <Input
              label="Headline (optional)"
              value={form.headline}
              maxLength={HEADLINE_MAX}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
            />
            <Input
              label="Link (optional)"
              value={form.link_path}
              placeholder="/shop?category=women"
              error={linkError(form.link_path.trim())}
              onChange={(e) => setForm({ ...form, link_path: e.target.value })}
            />
            <Stack direction="row" gap="3">
              <Button type="submit" loading={submitting} disabled={uploading}>
                {form.id ? 'Save Changes' : 'Save Cover'}
              </Button>
              <Button type="button" variant="secondary" disabled={uploading} onClick={closeForm}>
                Cancel
              </Button>
            </Stack>
          </Stack>
        )}
      </Dialog>
    </Box>
  )
}
