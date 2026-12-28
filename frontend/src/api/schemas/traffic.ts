import { z } from 'zod'

const CountsSchema = z.object({ views: z.number().int(), visitors: z.number().int() })

export const TrafficSchema = z.object({
  totals: CountsSchema,
  previous: CountsSchema,
  daily: z.array(CountsSchema.extend({ date: z.string() })),
  top_products: z.array(z.object({ name: z.string(), slug: z.string(), views: z.number().int() })),
  /** `host` is null for direct visits. */
  sources: z.array(z.object({ host: z.string().nullable(), visitors: z.number().int() })),
  devices: z.object({ mobile: z.number().int(), desktop: z.number().int(), tablet: z.number().int() }),
})

export type Traffic = z.infer<typeof TrafficSchema>
