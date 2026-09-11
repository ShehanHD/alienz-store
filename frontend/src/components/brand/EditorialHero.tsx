import { AspectRatio, Grid, Skeleton } from '@shehandon/vcs-ui'
import { ButtonLink } from './ButtonLink'
import styles from './EditorialHero.module.css'

export interface EditorialHeroCta {
  readonly label: string
  readonly to: string
}

interface Props {
  readonly kicker: string
  /** Upright part of the headline, e.g. "Quiet Luxury,". */
  readonly headline: string
  /** Italic words that follow it, e.g. "Made to Move". */
  readonly accent: string
  readonly cta: EditorialHeroCta
  readonly imageUrl?: string
  readonly loading?: boolean
}

/** Editorial split hero: image on one side, kicker + serif headline + CTA on the other. */
export function EditorialHero({ kicker, headline, accent, cta, imageUrl, loading = false }: Props) {
  let media = <span className={styles.placeholder} aria-hidden="true" />
  if (loading) media = <Skeleton variant="rect" animation="shimmer" className={styles.fill} />
  else if (imageUrl) media = <img src={imageUrl} alt="" className={`${styles.fill} ${styles.image}`} />

  return (
    <Grid as="section" columns={{ base: 1, md: 2 }} gap="0" className={styles.hero}>
      <AspectRatio ratio="4 / 5" className={styles.media}>
        {media}
      </AspectRatio>
      <div className={styles.copy}>
        <span className={styles.rule} aria-hidden="true" />
        <p className={styles.kicker}>{kicker}</p>
        <h1 className={styles.headline}>
          {headline} <em className={styles.accent}>{accent}</em>
        </h1>
        <ButtonLink to={cta.to}>{cta.label}</ButtonLink>
      </div>
    </Grid>
  )
}
