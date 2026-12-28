import { act } from '@testing-library/react'

/**
 * Lets every pending mocked request — and the state updates and effects it
 * triggers — settle inside act(), so no update lands after a test ends.
 */
export function settle(): Promise<void> {
  return act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)))
}
