import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { BELOW_MD_QUERY, useIsBelowMd, useMediaQuery } from './useMediaQuery'

interface FakeMediaQueryList {
  matches: boolean
  addEventListener: (type: 'change', listener: () => void) => void
  removeEventListener: (type: 'change', listener: () => void) => void
}

function stubMatchMedia(initial: boolean) {
  const listeners = new Set<() => void>()
  const queries: string[] = []
  const list: FakeMediaQueryList = {
    matches: initial,
    addEventListener: (_type, listener) => {
      listeners.add(listener)
    },
    removeEventListener: (_type, listener) => {
      listeners.delete(listener)
    },
  }
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => {
      queries.push(query)
      return list
    },
  })
  return {
    queries,
    set(matches: boolean) {
      list.matches = matches
      listeners.forEach((listener) => listener())
    },
  }
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('useMediaQuery', () => {
  it('is false where matchMedia is unavailable', () => {
    const { result } = renderHook(() => useMediaQuery('(max-width: 10px)'))
    expect(result.current).toBe(false)
  })

  it('follows the below-md query as it changes', () => {
    const media = stubMatchMedia(true)
    const { result } = renderHook(() => useIsBelowMd())
    expect(result.current).toBe(true)
    expect(media.queries).toContain(BELOW_MD_QUERY)
    act(() => media.set(false))
    expect(result.current).toBe(false)
  })
})
