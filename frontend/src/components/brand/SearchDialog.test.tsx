import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { SearchDialog } from './SearchDialog'

function Where() {
  const { pathname, search } = useLocation()
  return <p>{pathname + search}</p>
}

function renderDialog() {
  const onClose = vi.fn()
  render(<MemoryRouter><Where /><SearchDialog open onClose={onClose} /></MemoryRouter>)
  return onClose
}

it('opens the shop with the search and closes', async () => {
  const onClose = renderDialog()
  await userEvent.type(screen.getByRole('searchbox'), '  black & white{Enter}')
  expect(screen.getByText('/shop?search=black+%26+white')).toBeInTheDocument()
  expect(onClose).toHaveBeenCalledOnce()
})

it('ignores an empty search', async () => {
  const onClose = renderDialog()
  await userEvent.type(screen.getByRole('searchbox'), '   {Enter}')
  expect(screen.getByText('/')).toBeInTheDocument()
  expect(onClose).not.toHaveBeenCalled()
})
