import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Box, Grid, Stack } from '@shehandon/vcs-ui'
import { useFeaturedImage } from '../../hooks/useFeaturedImage'
import { useIsBelowMd } from '../../hooks/useMediaQuery'
import styles from './AuthLayout.module.css'

const DEFAULT_SUBTITLE = 'Sign in to access your account, orders and wishlist.'

interface Props {
  readonly children: ReactNode
  /** Sub-line shown under the brand headline (defaults to the sign-in copy). */
  readonly brandSubtitle?: string
}

/**
 * Shared shell for the auth pages (spec §4.1): an Espresso Night brand panel (the first
 * featured product's image under a night overlay, the inverted logo, the headline) beside
 * an ivory form panel. Below md the brand panel is a slim bar with only the logo.
 */
export function AuthLayout({ children, brandSubtitle = DEFAULT_SUBTITLE }: Props) {
  const imageUrl = useFeaturedImage()
  // Below md the brand panel is a slim logo bar, so don't make phones download the photo.
  const isBelowMd = useIsBelowMd()
  const showImage = Boolean(imageUrl) && !isBelowMd

  return (
    <Grid columns={{ base: 1, md: 2 }} gap="0" className={styles.split}>
      <Box className={styles.brand} data-mode="dark">
        {showImage && (
          <>
            <img src={imageUrl} alt="" className={styles.image} />
            <span className={styles.overlay} aria-hidden="true" />
          </>
        )}
        <div className={styles.brandInner}>
          <Link to="/" className={styles.logoLink}>
            <img src="/logo.png" alt="The Alienz" className={styles.logo} />
          </Link>
          <div className={styles.brandCopy}>
            <p className={styles.brandHeadline}>
              Curated luxury
              <br />
              for the discerning few.
            </p>
            <p className={styles.brandSub}>{brandSubtitle}</p>
          </div>
          <span className={styles.brandFoot}>© {new Date().getFullYear()} The Alienz</span>
        </div>
      </Box>

      <Box className={styles.formPanel}>
        <Stack direction="column" gap="6" className={styles.formInner}>
          <Link to="/" className={styles.backToStore}>
            <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />
            Back to store
          </Link>
          {children}
        </Stack>
      </Box>
    </Grid>
  )
}
