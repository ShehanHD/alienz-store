import { Link } from 'react-router-dom'
import styles from './SectionHeader.module.css'

export interface SectionHeaderAction {
  readonly label: string
  readonly to: string
}

interface Props {
  readonly title: string
  /** Optional trailing link, e.g. "View all" → /shop. */
  readonly action?: SectionHeaderAction
}

/** Serif section title with an optional trailing link. */
export function SectionHeader({ title, action }: Props) {
  return (
    <div className={styles.row}>
      <h2 className={styles.title}>{title}</h2>
      {action && (
        <Link to={action.to} className={styles.action}>
          {action.label}
        </Link>
      )}
    </div>
  )
}
