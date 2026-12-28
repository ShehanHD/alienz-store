import { z } from 'zod'
import { ProductSchema } from './products'

export const WishlistItemSchema = z.object({
  id: z.guid(),
  user_id: z.guid(),
  product_id: z.guid(),
  product: ProductSchema.optional(),
  created_at: z.string(),
})

export const WishlistSchema = z.array(WishlistItemSchema)
