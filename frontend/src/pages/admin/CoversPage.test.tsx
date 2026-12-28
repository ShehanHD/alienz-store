import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@shehandon/vcs-ui'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cover } from '../../types'
import { settle } from '../../test-utils'
import { CoversPage } from './CoversPage'

const api = vi.hoisted(() => ({
  getCovers: vi.fn(), createCover: vi.fn(), updateCover: vi.fn(), deleteCover: vi.fn(),
  reorderCovers: vi.fn(), uploadCoverImage: vi.fn(),
}))
const confirm = vi.hoisted(() => vi.fn())
const compressImage = vi.hoisted(() => vi.fn())
vi.mock('../../api/covers', () => api)
vi.mock('../../contexts/ConfirmContext', () => ({ useConfirm: () => confirm }))
vi.mock('../../utils/compressImage', () => ({ compressImage }))

const A: Cover = { id: 'a', image_url: 'https://cdn.test/a.webp', headline: 'Alpha', link_path: '/shop', display_order: 0, created_at: '' }
const B: Cover = { id: 'b', image_url: 'https://cdn.test/b.webp', headline: null, link_path: null, display_order: 10, created_at: '' }

async function renderPage() {
  render(<ToastProvider><CoversPage /></ToastProvider>)
  await settle()
}
const rows = () => within(screen.getByRole('list', { name: 'Covers' })).getAllByRole('listitem')
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
async function upload(file: File) {
  const input = screen.getByRole('dialog').querySelector('input[type="file"]')
  if (!(input instanceof HTMLInputElement)) throw new Error('no file input')
  await userEvent.upload(input, file)
  await settle()
}

beforeEach(() => {
  for (const mock of [...Object.values(api), confirm, compressImage]) mock.mockReset()
  api.getCovers.mockResolvedValue([A, B])
  compressImage.mockImplementation((file: File) => Promise.resolve(file))
})

describe('CoversPage', () => {
  it('lists the covers', async () => {
    await renderPage()
    expect(rows().map((r) => r.textContent)).toEqual(['Alpha/shop', 'No headlineNo link'])
  })

  it('reports a failed load', async () => {
    api.getCovers.mockRejectedValue(new Error('offline'))
    await renderPage()
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load covers')
  })

  it('needs an image, then adds the cover last', async () => {
    const file = new File(['x'], 'c.png', { type: 'image/png' })
    api.uploadCoverImage.mockResolvedValue('https://cdn.test/c.webp')
    api.createCover.mockResolvedValue({ ...B, id: 'c', headline: 'Gamma', display_order: 20 })
    await renderPage()
    await click('Add Cover')
    await userEvent.type(screen.getByLabelText('Headline (optional)'), 'Gamma')
    await click('Save Cover')
    expect(screen.getByRole('alert')).toHaveTextContent('Upload an image first.')
    expect(api.createCover).not.toHaveBeenCalled()

    await upload(file)
    expect(compressImage).toHaveBeenCalledWith(file, 2400)
    await click('Save Cover')
    await settle()
    expect(api.createCover).toHaveBeenCalledWith({
      image_url: 'https://cdn.test/c.webp', headline: 'Gamma', link_path: null, display_order: 20,
    })
    expect(rows()).toHaveLength(3)
  })

  it('stays open while an image uploads', async () => {
    api.uploadCoverImage.mockReturnValue(new Promise(() => undefined))
    await renderPage()
    await click('Add Cover')
    await upload(new File(['x'], 'c.png', { type: 'image/png' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })

  it('edits a cover but refuses a link to another site', async () => {
    api.updateCover.mockResolvedValue({ ...A, link_path: '/contact' })
    await renderPage()
    await click('Edit Alpha')
    const link = screen.getByLabelText('Link (optional)')
    await userEvent.clear(link)
    await userEvent.type(link, '//evil.test')
    await click('Save Changes')
    expect(screen.getByText('Use a page on this site, such as /shop')).toBeInTheDocument()
    expect(api.updateCover).not.toHaveBeenCalled()

    await userEvent.clear(link)
    await userEvent.type(link, '/contact')
    await click('Save Changes')
    await settle()
    expect(api.updateCover).toHaveBeenCalledWith('a', {
      image_url: A.image_url, headline: 'Alpha', link_path: '/contact', display_order: 0,
    })
    expect(rows()[0]).toHaveTextContent('/contact')
  })

  it('deletes only after confirmation', async () => {
    api.deleteCover.mockResolvedValue(undefined)
    confirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    await renderPage()
    await click('Delete Alpha')
    await settle()
    expect(api.deleteCover).not.toHaveBeenCalled()
    await click('Delete Alpha')
    await settle()
    expect(api.deleteCover).toHaveBeenCalledWith('a')
    expect(rows()).toHaveLength(1)
  })

  it('saves a dragged order, and restores the saved one when that fails', async () => {
    api.reorderCovers.mockRejectedValue(new Error('offline'))
    await renderPage()
    fireEvent.dragStart(rows()[0]!)
    fireEvent.dragOver(rows()[1]!)
    expect(rows()[1]).toHaveTextContent('Alpha')
    fireEvent.dragEnd(rows()[1]!)
    await settle()
    expect(api.reorderCovers).toHaveBeenCalledWith([{ id: 'b', display_order: 0 }, { id: 'a', display_order: 10 }])
    expect(screen.getByText('Failed to save the new order. Please try again.')).toBeInTheDocument()
    expect(rows()[0]).toHaveTextContent('Alpha')
  })
})
