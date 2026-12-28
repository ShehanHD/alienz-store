import { useEffect, useState } from 'react'
import { Box, Grid, Skeleton, Stack } from '@shehandon/vcs-ui'
import { getCollaborators } from '../../api/collaborators'
import type { Collaborator } from '../../types'
import { SectionHeader } from '../brand/SectionHeader'
import styles from './CollaboratorsSection.module.css'

interface StripEntry {
  readonly collaborator: Collaborator
  /** The marquee repeats the list once for a seamless loop; the copy is hidden from assistive tech. */
  readonly copy: boolean
}

function imageStyle(c: Collaborator) {
  return c.image_url ? { backgroundImage: `url(${c.image_url})` } : undefined
}

export function CollaboratorsSection() {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getCollaborators()
      .then((items) => {
        if (active) setCollaborators(items)
      })
      .catch(() => {
        // The section hides when collaborators cannot be loaded.
        if (active) setCollaborators([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <Box as="section" mt="8" aria-hidden="true">
        <SectionHeader title="Collaborators" />
        <Grid columns={{ base: 1, sm: 2 }} gap="4">
          {[0, 1].map((i) => (
            <Stack key={i} direction="column" align="center" gap="3">
              <Skeleton variant="rect" animation="shimmer" width={140} height={140} />
              <Skeleton variant="text" animation="shimmer" width={80} />
            </Stack>
          ))}
        </Grid>
      </Box>
    )
  }

  if (collaborators.length === 0) return null

  const featured = collaborators.filter((c) => c.is_featured)
  const persons = collaborators.filter((c) => !c.is_featured && c.collab_type === 'person')
  const logos = collaborators.filter((c) => !c.is_featured && c.collab_type === 'logo')

  function renderStrip(items: Collaborator[]) {
    const scrolling = items.length > 1
    const entries: StripEntry[] = items.map((collaborator) => ({ collaborator, copy: false }))
    if (scrolling) entries.push(...items.map((collaborator) => ({ collaborator, copy: true })))
    return (
      <div className={styles.stripWrap}>
        <div className={scrolling ? styles.strip : styles.stripStatic}>
          {entries.map(({ collaborator: c, copy }) => (
            <a
              key={`${c.id}-${copy ? 'copy' : 'main'}`}
              href={c.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={c.name}
              aria-hidden={copy || undefined}
              tabIndex={copy ? -1 : undefined}
              className={c.collab_type === 'logo' ? styles.stripItemLogo : styles.stripItem}
            >
              <div className={c.collab_type === 'person' ? styles.stripImagePerson : styles.stripImageLogo} style={imageStyle(c)} />
              {c.collab_type === 'person' && <span className={styles.stripName}>{c.name}</span>}
            </a>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Box as="section" mt="8">
      <SectionHeader title="Collaborators" />

      {featured.length > 0 && (
        <Grid columns={{ base: 1, sm: 2 }} gap="4">
          {featured.map((c) => (
            <a
              key={c.id}
              href={c.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={c.name}
              className={styles.heroCard}
            >
              <div className={c.collab_type === 'person' ? styles.heroImagePerson : styles.heroImageLogo} style={imageStyle(c)} />
              {c.collab_type === 'person' && <span className={styles.heroName}>{c.name}</span>}
            </a>
          ))}
        </Grid>
      )}

      {persons.length > 0 && renderStrip(persons)}
      {logos.length > 0 && renderStrip(logos)}
    </Box>
  )
}
