import '@testing-library/jest-dom'
import { vi } from 'vitest'

// jsdom only logs "Not implemented" for scrollTo; App scrolls to the top on every new page.
window.scrollTo = vi.fn()
