import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FadeImage } from './FadeImage'

// FadeImage remembers loaded srcs for the whole session (a module-level Set that
// survives between tests in this file), so every test uses its own src.
describe('FadeImage', () => {
  it('fades a first load in once the image has loaded', () => {
    render(<FadeImage src="first-load.webp" alt="First load" />)
    const img = screen.getByRole('img', { name: 'First load' })
    const beforeLoad = img.className
    fireEvent.load(img)
    expect(img.className).not.toBe(beforeLoad)
  })

  it('shows a src that already loaded this session without fading again', () => {
    const first = render(<FadeImage src="revisit.webp" alt="Revisit" />)
    const firstImg = screen.getByRole('img', { name: 'Revisit' })
    const beforeLoad = firstImg.className
    fireEvent.load(firstImg)
    const loaded = firstImg.className
    expect(loaded).not.toBe(beforeLoad)
    first.unmount()

    render(<FadeImage src="revisit.webp" alt="Revisit" />)
    expect(screen.getByRole('img', { name: 'Revisit' }).className).toBe(loaded)
  })
})
