import type { ReactNode } from 'react'
import layout from './AuthLayout.module.css'
import styles from './AuthMessage.module.css'

interface Props {
  /** The page's h1. */
  readonly title: string
  readonly description?: ReactNode
  /** Actions: links, buttons or a small form. */
  readonly children?: ReactNode
}

/** Centred status message for the auth pages (check your email, confirmed, expired…). */
export function AuthMessage({ title, description, children }: Props) {
  return (
    <div className={styles.message}>
      <div>
        <h1 className={layout.heading}>{title}</h1>
        {description && <p className={layout.subheading}>{description}</p>}
      </div>
      {children && <div className={styles.actions}>{children}</div>}
    </div>
  )
}
