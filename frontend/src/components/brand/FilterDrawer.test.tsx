import { useState } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import type { Category } from '../../types'
import { FilterDrawer } from './FilterDrawer'

const CATEGORIES: Category[] = [
  { id: 'c1', name: 'Women', slug: 'women', sort_order: 1, show_in_navbar: true },
  { id: 'c2', name: 'Men', slug: 'men', sort_order: 2, show_in_navbar: true },
]
const COLORS = [{ name: 'Black', hex: '#000000' }, { name: 'Ivory', hex: '#f4f1ea' }]
const SIZES = ['S', 'M', 'L']

function LocationProbe() {
  const { search } = useLocation()
  return <p data-testid="search">{search}</p>
}

function Harness({ sizes = SIZES }: { readonly sizes?: readonly string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Filter</button>
      <FilterDrawer open={open} onClose={() => setOpen(false)} categories={CATEGORIES} colors={COLORS} sizes={sizes} />
      <LocationProbe />
    </>
  )
}

async function openAt(path: string, sizes?: readonly string[]) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <Harness sizes={sizes} />
    </MemoryRouter>,
  )
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const drawer = screen.getByRole('dialog', { name: 'Filters' })
  await waitFor(() => expect(drawer).toHaveFocus())
  return { user, drawer }
}

const currentSearch = () => screen.getByTestId('search').textContent
const drawerClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('FilterDrawer', () => {
  it('lists sizes by size rank with unknown sizes last', async () => {
    const { drawer } = await openAt('/shop', ['L', 'One Size', 'S', 'M'])
    const sizes = within(within(drawer).getByRole('group', { name: 'Size' })).getAllByRole('button')
    expect(sizes.map((b) => b.textContent)).toEqual(['S', 'M', 'L', 'One Size'])
  })

  it('starts from the filters in the URL', async () => {
    const { drawer } = await openAt('/shop?category=women&max_price=500&color=Black&size=S')
    expect(within(drawer).getByRole('radio', { name: 'Women' })).toHaveAttribute('aria-checked', 'true')
    expect(within(drawer).getByRole('slider', { name: 'Max price' })).toHaveValue('500')
    expect(within(drawer).getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(drawer).getByRole('button', { name: 'S' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('writes the chosen filters to the URL on Apply and closes', async () => {
    const { user, drawer } = await openAt('/shop')
    await user.click(within(drawer).getByRole('radio', { name: 'Men' }))
    fireEvent.change(within(drawer).getByRole('slider', { name: 'Min price' }), { target: { value: '100' } })
    await user.click(within(drawer).getByRole('button', { name: 'Ivory' }))
    await user.click(within(drawer).getByRole('button', { name: 'M' }))
    await user.click(within(drawer).getByRole('button', { name: 'Apply' }))
    await drawerClosed()
    expect(currentSearch()).toBe('?category=men&min_price=100&color=Ivory&size=M')
  })

  it('drops the page number when applying', async () => {
    const { user, drawer } = await openAt('/shop?size=S&page=3')
    await user.click(within(drawer).getByRole('button', { name: 'Apply' }))
    await drawerClosed()
    expect(currentSearch()).toBe('?size=S')
  })

  it('clears every filter on Clear', async () => {
    const { user, drawer } = await openAt('/shop?category=women&size=S&page=2')
    await user.click(within(drawer).getByRole('button', { name: 'Clear' }))
    await drawerClosed()
    expect(currentSearch()).toBe('')
  })

  it('closes on Esc without changing the URL and returns focus to the trigger', async () => {
    const { user } = await openAt('/shop?size=S')
    await user.keyboard('{Escape}')
    await drawerClosed()
    expect(currentSearch()).toBe('?size=S')
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus()
  })

  it('goes full screen below md', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }),
    })
    const { drawer } = await openAt('/shop')
    expect(drawer.className).toMatch(/_panel--full_/)
  })
})
