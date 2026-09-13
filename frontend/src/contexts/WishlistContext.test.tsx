import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../types'
import { settle } from '../test-utils'
import { WishlistProvider, useWishlist } from './WishlistContext'

const mockGetWishlist = vi.hoisted(() => vi.fn())
const mockAdd = vi.hoisted(() => vi.fn())
const mockRemove = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => {
  const state: { user: User | null } = { user: null }
  return state
})

vi.mock('../api/wishlist', () => ({
  getWishlist: mockGetWishlist,
  addToWishlist: mockAdd,
  removeFromWishlist: mockRemove,
}))
vi.mock('../hooks/useAuth', () => ({ useAuth: () => auth }))

const USER: User = {
  id: 'u1', email: 'ada@example.com', role: 'client', first_name: 'Ada', last_name: 'Lovelace',
  phone: '', is_active: true, created_at: '',
}

const savedItem = (productId: string) => ({ id: `w-${productId}`, user_id: 'u1', product_id: productId, created_at: '' })

function wrapper({ children }: { children: ReactNode }) {
  return <WishlistProvider>{children}</WishlistProvider>
}

beforeEach(() => {
  auth.user = null
  mockGetWishlist.mockReset()
  mockAdd.mockReset()
  mockRemove.mockReset()
})

describe('WishlistProvider', () => {
  it('loads the saved products of a signed-in user', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))
    expect(result.current.isWishlisted('p2')).toBe(false)
  })

  it("keeps the hearts when the signed-in user's details change", async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    const { result, rerender } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))

    auth.user = { ...USER, first_name: 'Changed' }
    rerender()

    expect(result.current.isWishlisted('p1')).toBe(true)
    expect(mockGetWishlist).toHaveBeenCalledTimes(1)
  })

  it('does not load anything for guests', async () => {
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await settle()
    expect(mockGetWishlist).not.toHaveBeenCalled()
    expect(result.current.isWishlisted('p1')).toBe(false)
  })

  it('adds an unsaved product and removes a saved one', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    mockAdd.mockResolvedValue(undefined)
    mockRemove.mockResolvedValue(undefined)
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))

    await act(() => result.current.toggle('p2'))
    expect(mockAdd).toHaveBeenCalledWith('p2')
    expect(result.current.isWishlisted('p2')).toBe(true)

    await act(() => result.current.toggle('p1'))
    expect(mockRemove).toHaveBeenCalledWith('p1')
    expect(result.current.isWishlisted('p1')).toBe(false)
  })

  it('reverts and rejects when the update fails', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([])
    mockAdd.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await settle()
    await act(async () => {
      await expect(result.current.toggle('p2')).rejects.toThrow('offline')
    })
    expect(result.current.isWishlisted('p2')).toBe(false)
  })

  it('ignores a second toggle of the same product while the first is in flight', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([])
    let resolveAdd: () => void = () => {}
    mockAdd.mockImplementation(() => new Promise<void>((resolve) => { resolveAdd = resolve }))
    mockRemove.mockResolvedValue(undefined)
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await settle()

    let first: Promise<void> = Promise.resolve()
    act(() => {
      first = result.current.toggle('p2')
    })
    expect(result.current.isWishlisted('p2')).toBe(true)

    await act(async () => {
      const second = result.current.toggle('p2')
      resolveAdd()
      await Promise.all([first, second])
    })
    expect(mockAdd).toHaveBeenCalledTimes(1)
    expect(mockRemove).not.toHaveBeenCalled()
    expect(result.current.isWishlisted('p2')).toBe(true)
  })

  it('removes a saved product optimistically', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    mockRemove.mockResolvedValue(undefined)
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))

    await act(() => result.current.remove('p1'))
    expect(mockRemove).toHaveBeenCalledWith('p1')
    expect(mockAdd).not.toHaveBeenCalled()
    expect(result.current.isWishlisted('p1')).toBe(false)
  })

  it('keeps the product and rejects when removing fails', async () => {
    auth.user = USER
    mockGetWishlist.mockResolvedValue([savedItem('p1')])
    mockRemove.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useWishlist(), { wrapper })
    await waitFor(() => expect(result.current.isWishlisted('p1')).toBe(true))

    await act(async () => {
      await expect(result.current.remove('p1')).rejects.toThrow('offline')
    })
    expect(result.current.isWishlisted('p1')).toBe(true)
  })

  it('throws outside the provider', () => {
    // React re-dispatches render errors as a window "error" event, which jsdom
    // prints to stderr; cancel it (and React's console.error) for this test only.
    const cancel = (e: ErrorEvent) => e.preventDefault()
    window.addEventListener('error', cancel)
    const mute = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(() => renderHook(() => useWishlist())).toThrow('useWishlist must be used within WishlistProvider')
    } finally {
      window.removeEventListener('error', cancel)
      mute.mockRestore()
    }
  })
})
