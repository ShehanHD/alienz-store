import type { BadgeProps } from '@shehandon/vcs-ui'
import type { EnquiryStatus } from '../../types'

export interface EnquiryStatusDisplay {
  readonly label: string
  readonly color: NonNullable<BadgeProps['color']>
}

/** Badge label and colour per enquiry status (subtle badges; all ≥ 4.5:1 on their tint). */
export const ENQUIRY_STATUS_DISPLAY: Readonly<Record<EnquiryStatus, EnquiryStatusDisplay>> = {
  new: { label: 'New', color: 'info' },
  read: { label: 'Read', color: 'default' },
  accepted: { label: 'Accepted', color: 'success' },
  rejected: { label: 'Rejected', color: 'danger' },
}

/** "5 Mar 2026". */
export function formatEnquiryDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
