import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Traffic } from '../../api/schemas/traffic'
import { settle } from '../../test-utils'
import { TrafficSection } from './TrafficSection'

const getTraffic = vi.hoisted(() => vi.fn())
vi.mock('../../api/traffic', () => ({ getTraffic }))
// The chart needs ResizeObserver, which jsdom does not have.
vi.mock('@shehandon/vcs-ui', async (load) => ({ ...(await load<object>()), LineChart: () => null }))

const DATA: Traffic = {
  totals: { views: 30, visitors: 12 },
  previous: { views: 20, visitors: 0 },
  daily: [{ date: '2026-03-05', views: 30, visitors: 12 }],
  top_products: [{ name: 'Hoodie', slug: 'hoodie', views: 9 }],
  sources: [{ host: null, visitors: 7 }, { host: 'instagram.com', visitors: 5 }],
  devices: { mobile: 8, desktop: 4, tablet: 0 },
}

beforeEach(() => {
  getTraffic.mockReset().mockResolvedValue(DATA)
})

it('shows totals, products, sources and the devices in use', async () => {
  render(<TrafficSection />)
  await settle()
  expect(screen.getByText('Visitors').parentElement).toHaveTextContent('12')
  expect(screen.getByText('Page views').parentElement).toHaveTextContent('50%')
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'Hoodie9', 'Direct or unknown7', 'instagram.com5', 'Phone8', 'Computer4',
  ])
})

it('loads the chosen period', async () => {
  render(<TrafficSection />)
  await settle()
  await userEvent.click(screen.getByText('30 days'))
  await settle()
  expect(getTraffic.mock.calls).toEqual([[7], [30]])
})

it('reports a failure', async () => {
  getTraffic.mockRejectedValue(new Error('offline'))
  render(<TrafficSection />)
  await settle()
  expect(screen.getByRole('alert')).toHaveTextContent('Failed to load traffic')
})
