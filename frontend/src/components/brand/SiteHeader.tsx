import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, LogIn, LogOut, Search, ShieldCheck, User } from 'lucide-react'
import { MobileMenu, Navbar } from '@shehandon/vcs-ui'
import type { NavItem, RenderLink } from '@shehandon/vcs-ui'
import { useAuth } from '../../hooks/useAuth'
import { useDrawerFocus } from '../../hooks/useDrawerFocus'
import { useNavbarCategories } from '../../hooks/useNavbarCategories'
import { useConfirm } from '../../contexts/ConfirmContext'
import { SearchDialog } from './SearchDialog'
import styles from './SiteHeader.module.css'

interface ActionLink {
  readonly key: string
  readonly to: string
  readonly label: string
  readonly icon: ReactNode
  readonly active: boolean
}

const ICON = { size: 14, strokeWidth: 1.5, 'aria-hidden': true } as const

const renderLink: RenderLink = (item, inner) => <Link to={item.href ?? '/'}>{inner}</Link>

/** Site header: All + category links, centred logo, search, account links, mobile menu below md. */
export function SiteHeader() {
  const { user, logout } = useAuth()
  const confirm = useConfirm()
  const categories = useNavbarCategories()
  const { pathname, search } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  // MobileMenu forwards the ref to its Drawer; the hook makes the focus moves the Drawer misses.
  const menuRef = useDrawerFocus(menuOpen)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname, search])

  const params = new URLSearchParams(search)
  const showsCollection = pathname === '/' || pathname === '/shop'
  const activeCategory = showsCollection ? params.get('category') : null

  // "All" is the home page, which holds the whole collection. Search results are neither.
  const navItems: NavItem[] = [
    { key: 'all', label: 'All', href: '/', active: showsCollection && activeCategory === null && !params.has('search') },
    ...categories.map((c) => ({
      key: c.id,
      label: c.name,
      href: `/shop?category=${c.slug}`,
      active: activeCategory === c.slug,
    })),
  ]

  const isStaff = user?.role === 'admin' || user?.role === 'owner'
  const actions: ActionLink[] = [
    user
      ? { key: 'account', to: '/account', label: 'Account', icon: <User {...ICON} />, active: pathname === '/account' }
      : { key: 'login', to: '/auth/login', label: 'Login', icon: <LogIn {...ICON} />, active: pathname === '/auth/login' },
    ...(isStaff
      ? [{ key: 'admin', to: '/admin', label: 'Admin', icon: <ShieldCheck {...ICON} />, active: pathname.startsWith('/admin') }]
      : []),
    { key: 'wishlist', to: '/account/wishlist', label: 'Wishlist', icon: <Heart {...ICON} />, active: pathname === '/account/wishlist' },
  ]

  const handleLogout = () => {
    void confirm('Log out of your account?', { title: 'Log Out', confirmLabel: 'Log Out' }).then((ok) => {
      if (ok) void logout()
    })
  }

  const actionLinks = actions.map((a) => (
    <Navbar.Link key={a.key} asChild active={a.active}>
      <Link to={a.to}>
        <span className={styles.actionLabel}>
          {a.icon}
          {a.label}
        </span>
      </Link>
    </Navbar.Link>
  ))

  const logoutButton = user ? (
    <Navbar.Link onClick={handleLogout}>
      <span className={styles.actionLabel}>
        <LogOut {...ICON} />
        Logout
      </span>
    </Navbar.Link>
  ) : null

  return (
    <Navbar sticky bordered className={styles.bar}>
      <Navbar.Nav aria-label="Shop" items={navItems} renderLink={renderLink} className={styles.categories} />

      <Navbar.Brand className={styles.brand}>
        <Link to="/" className={styles.brandLink}>
          <img src="/logo.png" alt="The Alienz" className={styles.logo} />
        </Link>
      </Navbar.Brand>

      <Navbar.Actions className={styles.actions}>
        <button type="button" className={styles.search} aria-label="Search" aria-haspopup="dialog" onClick={() => setSearchOpen(true)}>
          <Search size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className={styles.desktopActions}>
          {actionLinks}
          {logoutButton}
        </span>
        <Navbar.Toggle onMenuClick={() => setMenuOpen((open) => !open)} />
      </Navbar.Actions>

      <MobileMenu ref={menuRef} open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" fullScreen>
        <nav aria-label="Main" className={styles.mobileNav}>
          {navItems.map((item) => (
            <Navbar.Link key={item.key} asChild active={item.active}>
              <Link to={item.href ?? '/'}>{item.label}</Link>
            </Navbar.Link>
          ))}
          {actionLinks}
          {logoutButton}
        </nav>
      </MobileMenu>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Navbar>
  )
}
