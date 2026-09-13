import { describe, expect, it } from 'vitest'
import { ENQUIRY_STATUS_DISPLAY, formatEnquiryDate } from './enquiryDisplay'

describe('ENQUIRY_STATUS_DISPLAY', () => {
  it('labels each status and picks its badge colour', () => {
    expect(ENQUIRY_STATUS_DISPLAY).toEqual({
      new: { label: 'New', color: 'info' },
      read: { label: 'Read', color: 'default' },
      accepted: { label: 'Accepted', color: 'success' },
      rejected: { label: 'Rejected', color: 'danger' },
    })
  })
})

describe('formatEnquiryDate', () => {
  // Dates avoid September (Node's ICU writes "Sept" for en-GB) and use midday UTC,
  // so every time zone formats the same day.
  it('writes the day, the short month and the year', () => {
    expect(formatEnquiryDate('2026-03-05T12:00:00Z')).toBe('5 Mar 2026')
    expect(formatEnquiryDate('2025-12-25T12:00:00+00:00')).toBe('25 Dec 2025')
  })
})
