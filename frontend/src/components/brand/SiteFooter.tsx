import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Box, Grid, Input, Stack, Textarea } from '@shehandon/vcs-ui'
import { submitEnquiry } from '../../api/enquiries'
import { Button } from '../ui/Button'
import { CONTACT, PHONE_HREF } from './contact'
import { InstagramIcon, TikTokIcon } from './SocialIcons'
import styles from './SiteFooter.module.css'

/** Espresso Night footer: logo, navigation, contact details and a message form. */
export function SiteFooter() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLElement>) => {
    e.preventDefault()
    setSent(false)
    setSending(true)
    setError('')
    try {
      await submitEnquiry({ name, email, phone: '', message })
      setSent(true)
      setName('')
      setEmail('')
      setMessage('')
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Box as="footer" data-mode="dark" px={{ base: '6', md: '12' }} py="12" className={styles.footer}>
      <Grid columns={{ base: 1, md: 2 }} gap="12">
        <Stack direction="column" gap="8">
          <img src="/logo.png" alt="The Alienz" className={styles.logo} />
          <Grid columns={{ base: 1, sm: 3 }} gap="8">
            <Stack direction="column" gap="2">
              <p className={styles.label}>Navigate</p>
              <Link to="/shop" className={styles.link}>Shop</Link>
              <Link to="/contact" className={styles.link}>Contact</Link>
              <Link to="/privacy" className={styles.link}>Privacy</Link>
            </Stack>
            <Stack direction="column" gap="2">
              <p className={styles.label}>Get in Touch</p>
              <a href={PHONE_HREF} className={styles.link}>{CONTACT.phone}</a>
              <a href={`mailto:${CONTACT.email}`} className={styles.link}>{CONTACT.email}</a>
            </Stack>
            <Stack direction="column" gap="2">
              <p className={styles.label}>Follow</p>
              <Stack direction="row" gap="3">
                <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={styles.social}>
                  <InstagramIcon />
                </a>
                <a href={CONTACT.tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className={styles.social}>
                  <TikTokIcon />
                </a>
              </Stack>
            </Stack>
          </Grid>
        </Stack>

        <Stack as="form" direction="column" gap="4" aria-label="Send a Message" onSubmit={(e) => void handleSubmit(e)}>
          <p className={styles.label}>Send a Message</p>
          <Input type="text" placeholder="Name" aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Textarea placeholder="Message" aria-label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={3} />
          {sent && <p className={styles.success} role="status">Message sent — we&apos;ll be in touch.</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button type="submit" loading={sending} className={styles.submit}>
            Send Message
          </Button>
        </Stack>
      </Grid>

      <p className={styles.copyright}>© {new Date().getFullYear()} The Alienz</p>
    </Box>
  )
}
