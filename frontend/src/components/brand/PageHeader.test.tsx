import type { ReactElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import { PageHeader } from './PageHeader'

function renderOnWomenPage(ui: ReactElement) {
  return render(
    <MemoryRouter initialEntries={['/shop/women']}>
      <Routes>
        <Route path="/shop/women" element={ui} />
        <Route path="/shop" element={<p>shop page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

/** Records whether PageHeader cancelled the next click, then cancels it so
 *  jsdom does not attempt a real (unimplemented) page navigation. React's
 *  root listener runs before this document-level listener. */
function observeNextClickDefault(): () => boolean | undefined {
  let observed: boolean | undefined
  document.addEventListener(
    'click',
    (e) => {
      observed = e.defaultPrevented
      e.preventDefault()
    },
    { once: true },
  )
  return () => observed
}

describe('PageHeader', () => {
  it('renders the title as the level-1 heading', () => {
    renderOnWomenPage(<PageHeader title="Women" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Women' })).toBeInTheDocument()
  })

  it('renders the description when given', () => {
    renderOnWomenPage(<PageHeader title="Women" description="Pieces cut like couture." />)
    expect(screen.getByText('Pieces cut like couture.')).toBeInTheDocument()
  })

  it('navigates in-app when a breadcrumb link is clicked', async () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Shop', to: '/shop' }, { label: 'Women' }]} />,
    )
    await userEvent.click(screen.getByRole('link', { name: 'Shop' }))
    expect(screen.getByText('shop page')).toBeInTheDocument()
  })

  it('keeps a real href on breadcrumb links', () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Shop', to: '/shop' }, { label: 'Women' }]} />,
    )
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  })

  it('renders no links without crumbs', () => {
    renderOnWomenPage(<PageHeader title="Women" />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('leaves modified clicks to the browser', () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Shop', to: '/shop' }, { label: 'Women' }]} />,
    )
    const defaultPrevented = observeNextClickDefault()
    fireEvent.click(screen.getByRole('link', { name: 'Shop' }), { ctrlKey: true })
    expect(defaultPrevented()).toBe(false)
    expect(screen.queryByText('shop page')).not.toBeInTheDocument()
  })

  it('does not intercept protocol-relative links', () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Elsewhere', to: '//example.com' }, { label: 'Women' }]} />,
    )
    const defaultPrevented = observeNextClickDefault()
    fireEvent.click(screen.getByRole('link', { name: 'Elsewhere' }))
    expect(defaultPrevented()).toBe(false)
  })

  it('renders the last crumb as the current page, not a link', () => {
    renderOnWomenPage(
      <PageHeader title="Women" crumbs={[{ label: 'Shop', to: '/shop' }, { label: 'Women' }]} />,
    )
    expect(screen.queryByRole('link', { name: 'Women' })).not.toBeInTheDocument()
  })
})
