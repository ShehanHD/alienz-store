import { NavLink, Outlet } from 'react-router-dom'
import { Container } from '@shehandon/vcs-ui'
import { PageHeader } from '../../components/brand/PageHeader'
import styles from './AccountLayout.module.css'

interface AccountTab {
  readonly to: string
  readonly label: string
  /** Overview matches /account only, not every page below it. */
  readonly end: boolean
}

const TABS: readonly AccountTab[] = [
  { to: '/account', label: 'Overview', end: true },
  { to: '/account/orders', label: 'Enquiries', end: false },
  { to: '/account/wishlist', label: 'Wishlist', end: false },
  { to: '/account/profile', label: 'Profile', end: false },
]

/**
 * Account area shell (spec §4.2): the "My Account" heading, line tabs linking to the
 * four account routes (NavLink sets aria-current="page"), then the page. Links, not
 * vcs-ui Tabs: Tabs are buttons for in-page panels and have no href.
 */
export function AccountLayout() {
  return (
    <Container size="lg" padding={{ base: '4', md: '6' }}>
      <PageHeader title="My Account" />
      <nav aria-label="Account" className={styles.tabs}>
        <ul role="list" className={styles.tabList}>
          {TABS.map((tab) => (
            <li key={tab.to}>
              <NavLink to={tab.to} end={tab.end} className={styles.tab}>
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.content}>
        <Outlet />
      </div>
    </Container>
  )
}
