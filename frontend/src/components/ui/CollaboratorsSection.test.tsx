import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Collaborator } from '../../types'
import { settle } from '../../test-utils'
import { CollaboratorsSection } from './CollaboratorsSection'

const mockGetCollaborators = vi.hoisted(() => vi.fn())
vi.mock('../../api/collaborators', () => ({ getCollaborators: mockGetCollaborators }))

function collaborator(overrides: Partial<Collaborator>): Collaborator {
  return {
    id: 'x', name: 'x', instagram_url: 'https://instagram.test/x', image_url: null,
    is_featured: false, display_order: 0, collab_type: 'person', created_at: '', ...overrides,
  }
}

beforeEach(() => {
  mockGetCollaborators.mockReset()
})

describe('CollaboratorsSection', () => {
  it('renders nothing when there are no collaborators', async () => {
    mockGetCollaborators.mockResolvedValue([])
    const { container } = render(<CollaboratorsSection />)
    await settle()
    expect(container).toBeEmptyDOMElement()
  })

  it('links every collaborator to Instagram in a new tab, once each for assistive tech', async () => {
    mockGetCollaborators.mockResolvedValue([
      collaborator({ id: 'a', name: 'Ada', instagram_url: 'https://instagram.test/ada', is_featured: true }),
      collaborator({ id: 'b', name: 'bea studio', instagram_url: 'https://instagram.test/bea' }),
      collaborator({ id: 'c', name: 'Cleo', instagram_url: 'https://instagram.test/cleo' }),
      collaborator({ id: 'm', name: 'Maison', instagram_url: 'https://instagram.test/maison', collab_type: 'logo' }),
    ])
    render(<CollaboratorsSection />)
    await settle()
    expect(screen.getByRole('heading', { level: 2, name: 'Collaborators' })).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.getAttribute('aria-label'))).toEqual(['Ada', 'bea studio', 'Cleo', 'Maison'])
    expect(links.every((l) => l.getAttribute('target') === '_blank' && l.getAttribute('rel') === 'noopener noreferrer')).toBe(true)
    expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', 'https://instagram.test/ada')
    // The name is data (rendered as received). The person strip scrolls, so it is
    // repeated once; only the repeat is hidden from assistive tech.
    const names = screen.getAllByText('bea studio')
    expect(names).toHaveLength(2)
    expect(names.map((name) => name.closest('a')?.getAttribute('aria-hidden') ?? null)).toEqual([null, 'true'])
  })
})
