import { Container } from '@shehandon/vcs-ui'
import { ButtonLink } from '../../components/brand/ButtonLink'
import styles from './NotFoundPage.module.css'

/** Catch-all page for unknown paths, inside the public layout. */
export function NotFoundPage() {
  return (
    <Container size="sm" padding={{ base: '4', md: '6' }} className={styles.page}>
      <img src="/logo.png" alt="The Alienz" className={styles.logo} />
      <h1 className={styles.title}>This page has moved on</h1>
      <ButtonLink to="/shop">Back to the shop</ButtonLink>
    </Container>
  )
}
