import { z } from 'zod'

/** GET/PUT /account/address return exactly these fields — no user_id (api/routers/account.py). */
export const AddressSchema = z.object({
  id: z.guid(),
  street: z.string(),
  city: z.string(),
  country: z.string(),
  postal_code: z.string(),
  is_default: z.boolean(),
})
