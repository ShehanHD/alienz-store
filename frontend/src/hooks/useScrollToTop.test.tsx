import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useScrollToTop } from './useScrollToTop'

const scrollTo = vi.fn()

function Page() {
  useScrollToTop()
  return null
}

function renderAt(path: string) {
  const router = createMemoryRouter([{ path: '*', element: <Page /> }], { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  scrollTo.mockReset()
  vi.stubGlobal('scrollTo', scrollTo)
})
afterEach(() => vi.unstubAllGlobals())

describe('useScrollToTop', () => {
  it('leaves the first page alone', () => {
    renderAt('/shop')
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it.each([
    ['/', '/shop/blue-dress'],
    ['/shop/blue-dress', '/shop/red-dress'],
    ['/shop?category=men', '/shop?category=women'],
    ['/contact', '/?page=2'],
  ])('goes to the top from %s to %s', async (from, to) => {
    const router = renderAt(from)
    await act(() => router.navigate(to))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0)
  })

  it('leaves Back to the browser', async () => {
    const router = renderAt('/shop')
    await act(() => router.navigate('/shop/blue-dress'))
    scrollTo.mockReset()
    await act(() => router.navigate(-1))
    expect(router.state.location.pathname).toBe('/shop')
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('leaves paging on the home page to HomePage', async () => {
    const router = renderAt('/')
    await act(() => router.navigate('/?page=2'))
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
