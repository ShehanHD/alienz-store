import { type FormEvent, useEffect, useState } from 'react'
import { Card, Grid, Stack, useToast } from '@shehandon/vcs-ui'
import { getAddress, upsertAddress, changePassword, updateProfile } from '../../api/account'
import { useAuth } from '../../hooks/useAuth'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import type { Address } from '../../types'
import styles from './ProfilePage.module.css'

type AddressForm = Omit<Address, 'id'>

const EMPTY_ADDRESS: AddressForm = { street: '', city: '', country: '', postal_code: '', is_default: false }

const MIN_PASSWORD_LENGTH = 8

/** The signed-in customer's details, delivery address and password. Route: /account/profile. */
export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const { toast } = useToast()

  const [firstName, setFirstName] = useState(user?.first_name ?? '')
  const [lastName, setLastName] = useState(user?.last_name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [address, setAddress] = useState<AddressForm>(EMPTY_ADDRESS)
  const [addressSaving, setAddressSaving] = useState(false)
  const [addressError, setAddressError] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name)
      setLastName(user.last_name)
      setPhone(user.phone ?? '')
    }
  }, [user])

  useEffect(() => {
    getAddress()
      .then((data) => {
        if (data) {
          setAddress({
            street: data.street,
            city: data.city,
            country: data.country,
            postal_code: data.postal_code,
            is_default: data.is_default,
          })
        }
      })
      // getAddress turns "no address yet" (404) into null, so a rejection is a real failure.
      .catch(() => setAddressError('Failed to load your address. Please try again.'))
  }, [])

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault()
    setProfileSaving(true)
    setProfileError(null)
    try {
      const saved = await updateProfile({ first_name: firstName, last_name: lastName, phone })
      // Replace the signed-in user so the account greeting shows the new name at once.
      updateUser(saved)
      toast({ title: 'Profile updated.', variant: 'success' })
    } catch {
      setProfileError('Failed to update profile. Please try again.')
    } finally {
      setProfileSaving(false)
    }
  }

  async function handleAddressSubmit(e: FormEvent) {
    e.preventDefault()
    setAddressSaving(true)
    setAddressError(null)
    try {
      await upsertAddress(address)
      toast({ title: 'Address saved.', variant: 'success' })
    } catch {
      setAddressError('Failed to save address. Please try again.')
    } finally {
      setAddressSaving(false)
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault()
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPwError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.')
      return
    }
    setPwSaving(true)
    setPwError(null)
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast({ title: 'Password changed.', variant: 'success' })
    } catch {
      setPwError('Failed to change password. Please check your current password.')
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <>
      <h2 className="visually-hidden">Profile</h2>
      <Stack direction="column" gap="6">
        <Card padding="lg">
          <Stack as="form" direction="column" gap="4" aria-label="Personal details" onSubmit={(e) => void handleProfileSubmit(e)}>
            <h3 className={styles.cardTitle}>Personal details</h3>
            {profileError && <p className={styles.error} role="alert">{profileError}</p>}
            <Grid columns={{ base: 1, sm: 2 }} gap="4">
              <Input label="First Name" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              <Input label="Last Name" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </Grid>
            <Input label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <p className={styles.emailNote}>{user?.email}</p>
            <Button type="submit" loading={profileSaving}>Save Details</Button>
          </Stack>
        </Card>

        <Card padding="lg">
          <Stack as="form" direction="column" gap="4" aria-label="Delivery address" onSubmit={(e) => void handleAddressSubmit(e)}>
            <h3 className={styles.cardTitle}>Delivery address</h3>
            {addressError && <p className={styles.error} role="alert">{addressError}</p>}
            <Input label="Street" autoComplete="street-address" value={address.street} onChange={(e) => setAddress((p) => ({ ...p, street: e.target.value }))} required />
            <Input label="City" autoComplete="address-level2" value={address.city} onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))} required />
            <Grid columns={{ base: 1, sm: 2 }} gap="4">
              <Input label="Country" autoComplete="country-name" value={address.country} onChange={(e) => setAddress((p) => ({ ...p, country: e.target.value }))} required />
              <Input label="Postal Code" autoComplete="postal-code" value={address.postal_code} onChange={(e) => setAddress((p) => ({ ...p, postal_code: e.target.value }))} required />
            </Grid>
            <Button type="submit" loading={addressSaving}>Save Address</Button>
          </Stack>
        </Card>

        <Card padding="lg">
          <Stack as="form" direction="column" gap="4" aria-label="Change password" onSubmit={(e) => void handlePasswordSubmit(e)}>
            <h3 className={styles.cardTitle}>Change password</h3>
            {pwError && <p className={styles.error} role="alert">{pwError}</p>}
            <Input label="Current Password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            <Input label="New Password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            <Input label="Confirm New Password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            <Button type="submit" loading={pwSaving}>Change Password</Button>
          </Stack>
        </Card>
      </Stack>
    </>
  )
}
