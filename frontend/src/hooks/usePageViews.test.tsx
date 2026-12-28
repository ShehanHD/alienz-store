import { act, render } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { settle } from '../test-utils'
import { usePageViews } from './usePageViews'

const recordPageView = vi.hoisted(() => vi.fn())
const auth = vi.hoisted((): { user: { role: string } | null; isLoading: boolean } => ({ user: null, isLoading: false }))
vi.mock('../api/traffic', () => ({ recordPageView }))
vi.mock('./useAuth', () => ({ useAuth: () => auth }))

let go: (to: string) => void = () => undefined
function Page() {
  usePageViews()
  go = useNavigate()
  return null
}
const ui = () => <MemoryRouter initialEntries={['/']}><Page /></MemoryRouter>

beforeEach(() => {
  recordPageView.mockReset().mockResolvedValue(undefined)
  Object.assign(auth, { user: null, isLoading: false })
  vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://instagram.com/')
})
afterEach(() => {
  vi.restoreAllMocks()
})

it('records each page once, with the referrer on the first only', () => {
  render(ui())
  act(() => go('/shop'))
  act(() => go('/shop?page=2'))
  expect(recordPageView.mock.calls).toEqual([['/', 'https://instagram.com/'], ['/shop', null]])
})

it('waits for the session, then does not count staff', () => {
  auth.isLoading = true
  const { rerender } = render(ui())
  expect(recordPageView).not.toHaveBeenCalled()
  Object.assign(auth, { user: { role: 'owner' }, isLoading: false })
  rerender(ui())
  act(() => go('/shop'))
  expect(recordPageView).not.toHaveBeenCalled()
})

it('counts signed-in customers and ignores a failed request', async () => {
  auth.user = { role: 'client' }
  recordPageView.mockRejectedValue(new Error('offline'))
  render(ui())
  await settle()
  expect(recordPageView).toHaveBeenCalledTimes(1)
})
