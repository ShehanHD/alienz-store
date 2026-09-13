import { Link } from 'react-router-dom'
import { Card, Grid } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import styles from './AccountDashboardPage.module.css'

interface OverviewLink {
  readonly to: string
  readonly title: string
  readonly description: string
}

const LINKS: readonly OverviewLink[] = [
  { to: '/account/orders', title: 'Enquiries', description: "Track the pieces you've asked about." },
  { to: '/account/wishlist', title: 'Wishlist', description: "Pieces you've saved for later." },
  { to: '/account/profile', title: 'Profile', description: 'Your details, address and password.' },
]

/** Account overview: a greeting and a card link to each account page. */
export function AccountDashboardPage() {
  const { user } = useAuth()
  const firstName = user?.first_name ?? ''

  return (
    <>
      <h2 className={styles.greeting}>Welcome back{firstName ? `, ${firstName}` : ''}</h2>
      <Grid as="ul" role="list" columns={{ base: 1, md: 3 }} gap={{ base: '4', md: '6' }} className={styles.grid}>
        {LINKS.map((link) => (
          <li key={link.to}>
            {/* A router Link around the Card: Card's own href is a plain <a> that reloads the SPA. */}
            <Link to={link.to} className={styles.link}>
              <Card padding="lg" className={styles.card}>
                <h3 className={styles.cardTitle}>{link.title}</h3>
                <p className={styles.cardText}>{link.description}</p>
              </Card>
            </Link>
          </li>
        ))}
      </Grid>
    </>
  )
}
