import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Card, Container, Grid, Stack, Textarea } from '@shehandon/vcs-ui'
import { submitEnquiry } from '../../api/enquiries'
import { PageHeader } from '../../components/brand/PageHeader'
import { CONTACT, PHONE_HREF } from '../../components/brand/contact'
import { InstagramIcon, TikTokIcon } from '../../components/brand/SocialIcons'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import styles from './ContactPage.module.css'

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const successRef = useRef<HTMLParagraphElement>(null)

  // On success the form, with the focused Send button, unmounts; move focus to the message.
  useEffect(() => {
    if (sent) successRef.current?.focus()
  }, [sent])

  const handleSubmit = async (e: FormEvent<HTMLElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await submitEnquiry({ name, email, phone: '', message })
      setSent(true)
    } catch {
      setError('Failed to send. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container size="lg" padding={{ base: '4', md: '6' }} className={styles.page}>
      <PageHeader title="Contact" />

      <Grid columns={{ base: 1, md: 2 }} gap={{ base: '8', md: '12' }}>
        <Stack direction="column" gap="6">
          <div className={styles.detail}>
            <p className={styles.label}>Phone</p>
            <a href={PHONE_HREF} className={styles.link}>{CONTACT.phone}</a>
          </div>
          <div className={styles.detail}>
            <p className={styles.label}>Email</p>
            <a href={`mailto:${CONTACT.email}`} className={styles.link}>{CONTACT.email}</a>
          </div>
          <div className={styles.detail}>
            <p className={styles.label}>Follow</p>
            <Stack direction="row" gap="4">
              <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer" className={styles.social}>
                <InstagramIcon />
                Instagram
              </a>
              <a href={CONTACT.tiktokUrl} target="_blank" rel="noopener noreferrer" className={styles.social}>
                <TikTokIcon />
                TikTok
              </a>
            </Stack>
          </div>
        </Stack>

        <Card padding="lg" className={styles.card}>
          {sent ? (
            <p ref={successRef} tabIndex={-1} className={styles.success} role="status">Thanks! We&apos;ll be in touch.</p>
          ) : (
            <Stack as="form" direction="column" gap="6" aria-label="Contact form" onSubmit={(e) => void handleSubmit(e)}>
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={5} />
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" loading={loading}>
                Send Message
              </Button>
            </Stack>
          )}
        </Card>
      </Grid>
    </Container>
  )
}
