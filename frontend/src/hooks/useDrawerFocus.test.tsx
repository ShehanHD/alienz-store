import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Drawer } from '@shehandon/vcs-ui'
import { describe, expect, it } from 'vitest'
import { useDrawerFocus } from './useDrawerFocus'

function Harness() {
  const [open, setOpen] = useState(false)
  const panelRef = useDrawerFocus(open)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open filters</button>
      <Drawer ref={panelRef} open={open} onClose={() => setOpen(false)} title="Filters">
        <p>Body</p>
      </Drawer>
    </>
  )
}

async function openDrawer() {
  const user = userEvent.setup()
  render(<Harness />)
  await user.click(screen.getByRole('button', { name: 'Open filters' }))
  await waitFor(() => expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveFocus())
  return user
}

async function expectClosedWithFocusOnTrigger() {
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.getByRole('button', { name: 'Open filters' })).toHaveFocus()
}

describe('useDrawerFocus', () => {
  it('moves focus into the drawer when it opens', async () => {
    await openDrawer()
  })

  it('returns focus to the trigger after Esc', async () => {
    const user = await openDrawer()
    await user.keyboard('{Escape}')
    await expectClosedWithFocusOnTrigger()
  })

  it('returns focus to the trigger after a backdrop click', async () => {
    const user = await openDrawer()
    await user.click(screen.getByTestId('drawer-backdrop'))
    await expectClosedWithFocusOnTrigger()
  })
})
