import type { MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb } from '@shehandon/vcs-ui'
import type { BreadcrumbItem } from '@shehandon/vcs-ui'
import styles from './PageHeader.module.css'

export interface PageHeaderCrumb {
  readonly label: string
  /** In-app path for earlier crumbs. Ignored on the last crumb, which is the current page. */
  readonly to?: string
}

interface Props {
  readonly title: string
  readonly crumbs?: readonly PageHeaderCrumb[]
  readonly description?: string
}

function isPlainLeftClick(e: MouseEvent<HTMLElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}

/** Serif page title with an optional breadcrumb trail, for content pages. */
export function PageHeader({ title, crumbs, description }: Props) {
  const navigate = useNavigate()
  const items: BreadcrumbItem[] = (crumbs ?? []).map(({ label, to }) => (to ? { label, href: to } : { label }))

  // Breadcrumb renders href items as plain anchors and ignores their onClick,
  // so plain left-clicks on in-app links are intercepted here to keep
  // navigation inside the SPA. Modified clicks (new tab etc.) keep the default.
  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || !(e.target instanceof Element) || !isPlainLeftClick(e)) return
    const href = e.target.closest('a')?.getAttribute('href')
    // In-app paths only: "//host" is protocol-relative, i.e. another site.
    if (!href || !href.startsWith('/') || href.startsWith('//')) return
    e.preventDefault()
    navigate(href)
  }

  return (
    <header className={styles.header}>
      {items.length > 0 && <Breadcrumb items={items} tone="neutral" onClick={handleClick} />}
      <h1 className={styles.title}>{title}</h1>
      {description && <p className={styles.description}>{description}</p>}
    </header>
  )
}
