import { Container } from '@shehandon/vcs-ui'
import { PageHeader } from '../../components/brand/PageHeader'
import { CONTACT } from '../../components/brand/contact'
import styles from './PrivacyPage.module.css'

/** Change this whenever the text below changes. */
const LAST_UPDATED = '28 December 2026'

/**
 * Privacy policy. It describes what the code really does: update it when the site starts
 * to collect, share or keep something new (see api/routers/enquiries, auth, account and traffic).
 */
export function PrivacyPage() {
  const email = (
    <a href={`mailto:${CONTACT.email}`} className={styles.link}>
      {CONTACT.email}
    </a>
  )

  return (
    <Container size="md" padding={{ base: '4', md: '6' }} className={styles.page}>
      <PageHeader title="Privacy policy" description={`Last updated ${LAST_UPDATED}`} />

      <div className={styles.text}>
        <section>
          <h2>Who we are</h2>
          <p>
            The Alienz runs alienz.store and is responsible for the personal data described here. For anything about
            your data, write to {email}.
          </p>
        </section>

        <section>
          <h2>What we collect, and why</h2>
          <h3>When you send an enquiry or a message</h3>
          <p>
            Your name, email and message and, for a product, your phone number and the size, colour and quantity you
            chose. We use them to answer you and handle your request, and we email you about its progress. We need them
            to take the steps you asked for.
          </p>
          <h3>When you create an account</h3>
          <p>
            Your name, email and password and, if you add them, your phone number and address. We also keep your
            wishlist and the enquiries you send while signed in. We use them to provide your account. Your password is
            stored in scrambled form, so we can&apos;t read it.
          </p>
          <h3>When you visit the site</h3>
          <p>
            We count visits to our shop pages: the page, the kind of device and the site you came from. To count each
            visitor once a day, we turn your IP address and browser details into a code using a random key, and delete
            the key after that day. We don&apos;t store your IP address in these statistics or follow you from one day
            to the next. We do this because we have a legitimate interest in knowing how the shop is used.
          </p>
          <p>We don&apos;t take payments on this site, show adverts or sell your data.</p>
        </section>

        <section>
          <h2>Cookies</h2>
          <p>
            We use one cookie, only when you sign in. It keeps you signed in for up to 7 days and the account
            can&apos;t work without it. We don&apos;t use advertising or tracking cookies.
          </p>
        </section>

        <section>
          <h2>Who else handles your data</h2>
          <p>These companies help us run the site and may process your data, including your IP address, to do so:</p>
          <ul>
            <li>Hostinger, which hosts the website</li>
            <li>Vercel, which runs the service behind it</li>
            <li>Supabase, which stores our database and images</li>
            <li>our email provider, which delivers our messages</li>
            <li>Google Fonts, which sends the site&apos;s lettering to your browser</li>
          </ul>
          <p>
            Some of them, including Vercel, process data in the United States. Our Instagram and TikTok links open those
            companies&apos; own sites, where their privacy policies apply.
          </p>
        </section>

        <section>
          <h2>How long we keep it</h2>
          <ul>
            <li>Account details: until you ask us to delete your account.</li>
            <li>
              Enquiries and messages: for as long as we need them to deal with your request and any follow-up, or until
              you ask us to delete them.
            </li>
            <li>Visit statistics: about 90 days.</li>
          </ul>
        </section>

        <section>
          <h2>Your rights</h2>
          <p>
            You can ask us for a copy of your data, or to correct it, delete it, limit how we use it or move it
            elsewhere. You can also object to our use of it. You can change your profile and address yourself in your
            account. For the rest, write to {email} and we&apos;ll reply within one month.
          </p>
          <p>
            If you&apos;re not happy with how we handle your data, you can complain to your data protection authority.
            In Italy that is the{' '}
            <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className={styles.link}>
              Garante per la protezione dei dati personali
            </a>
            .
          </p>
        </section>

        <section>
          <h2>Changes</h2>
          <p>If we change how we use your data, we&apos;ll update this page and the date at the top.</p>
        </section>
      </div>
    </Container>
  )
}
