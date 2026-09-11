import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Category } from '../types'
import { settle } from '../test-utils'
import { navbarCategories, useNavbarCategories } from './useNavbarCategories'

const mockGetCategories = vi.hoisted(() => vi.fn())
vi.mock('../api/categories', () => ({ getCategories: mockGetCategories }))

const CATEGORIES: Category[] = [
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
  { id: 'c3', name: 'Archive', slug: 'archive', sort_order: 0, show_in_navbar: false },
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
]

beforeEach(() => {
  mockGetCategories.mockReset()
})

describe('navbarCategories', () => {
  it('keeps navigation categories only, ordered by sort_order', () => {
    expect(navbarCategories(CATEGORIES).map((c) => c.slug)).toEqual(['women', 'men'])
  })
})

describe('useNavbarCategories', () => {
  it('loads the navigation categories', async () => {
    mockGetCategories.mockResolvedValue(CATEGORIES)
    const { result } = renderHook(() => useNavbarCategories())
    await waitFor(() => expect(result.current.map((c) => c.slug)).toEqual(['women', 'men']))
  })

  it('falls back to no categories when loading fails', async () => {
    mockGetCategories.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useNavbarCategories())
    await settle()
    expect(result.current).toEqual([])
  })
})
