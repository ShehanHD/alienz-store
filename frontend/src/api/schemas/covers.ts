import { z } from 'zod'

export const CoverSchema = z.object({
  id: z.string(),
  image_url: z.string(),
  headline: z.string().nullable(),
  link_path: z.string().nullable(),
  display_order: z.number(),
  created_at: z.string(),
}).passthrough()

export const CoversListSchema = z.array(CoverSchema)
