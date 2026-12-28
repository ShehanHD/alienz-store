import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ColorSwatches } from './ColorSwatches'

const COLORS = [{ name: 'Black', hex: '#000000' }, { name: 'Ivory', hex: '#f4f1ea' }, { name: 'Sage' }]

describe('ColorSwatches', () => {
  it('renders a labelled group with one toggle per colour', () => {
    render(<ColorSwatches label="Colour" colors={COLORS} value={['Ivory']} onChange={vi.fn()} />)
    const buttons = within(screen.getByRole('group', { name: 'Colour' })).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Black', 'Ivory', 'Sage'])
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
  })

  it('selects one colour at a time in single mode and clears on a second click', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<ColorSwatches label="Colour" mode="single" colors={COLORS} value={[]} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).toHaveBeenLastCalledWith(['Black'])
    rerender(<ColorSwatches label="Colour" mode="single" colors={COLORS} value={['Black']} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ivory' }))
    expect(onChange).toHaveBeenLastCalledWith(['Ivory'])
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('keeps a required single choice on a second click when not deselectable', async () => {
    const onChange = vi.fn()
    render(
      <ColorSwatches label="Colour" mode="single" deselectable={false} colors={COLORS} value={['Black']} onChange={onChange} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Ivory' }))
    expect(onChange).toHaveBeenLastCalledWith(['Ivory'])
  })

  it('toggles colours in and out in multiple mode', async () => {
    const onChange = vi.fn()
    render(<ColorSwatches label="Colour" colors={COLORS} value={['Black']} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ivory' }))
    expect(onChange).toHaveBeenLastCalledWith(['Black', 'Ivory'])
    await userEvent.click(screen.getByRole('button', { name: 'Black' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('paints the swatch from the colour hex and leaves it neutral without one', () => {
    render(<ColorSwatches label="Colour" colors={COLORS} value={[]} onChange={vi.fn()} />)
    const dot = (name: string) => screen.getByRole('button', { name }).querySelector('[aria-hidden="true"]')
    expect(dot('Black')).toHaveStyle({ backgroundColor: 'rgb(0, 0, 0)' })
    expect(dot('Sage')).not.toHaveAttribute('style')
  })
})
