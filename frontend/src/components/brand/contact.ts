/** The Alienz contact details, shown in the footer and on the contact page. */
export const CONTACT = {
  phone: '+39 389 143 8813',
  email: 'info@alienz.store',
  instagramUrl: 'https://www.instagram.com/the_alienz1?igsh=dHdtNHdldGQ2d2V1',
  tiktokUrl: 'https://www.tiktok.com/@the.alienz00?_r=1&_t=ZN-95ZHbGGzWuk',
} as const

/** tel: link for the phone number, spaces removed. */
export const PHONE_HREF = `tel:${CONTACT.phone.replace(/\s/g, '')}`
