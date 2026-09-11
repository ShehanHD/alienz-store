import styles from './MaintenancePage.module.css'

/** Standalone full-screen page (no header/footer) shown at /maintenance. */
export function MaintenancePage() {
  return (
    <main className={styles.page}>
      <img src="/logo.png" alt="The Alienz" className={styles.logo} />
      <span className={styles.rule} aria-hidden="true" />
      <h1 className={styles.title}>We&apos;ll be back soon</h1>
      <p className={styles.text}>The store is temporarily down for maintenance.</p>
    </main>
  )
}
