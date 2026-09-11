import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders with label and calls onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is disabled and shows loading state', () => {
    render(<Button loading>Save</Button>)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('defaults to the solid primary style', () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' }).className).toMatch(/_btn--primary_/)
  })

  it('renders secondary as an outline button', () => {
    render(<Button variant="secondary">Clear</Button>)
    expect(screen.getByRole('button', { name: 'Clear' }).className).toMatch(/_btn--outline_/)
  })

  it('renders tertiary as a text-link button', () => {
    render(<Button variant="tertiary">Back</Button>)
    expect(screen.getByRole('button', { name: 'Back' }).className).toMatch(/_btn--ghost_/)
  })
})
