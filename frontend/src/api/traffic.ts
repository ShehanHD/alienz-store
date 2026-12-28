import { getApiClient } from './client'
import { TrafficSchema } from './schemas/traffic'
import type { Traffic } from './schemas/traffic'

export type TrafficPeriod = 7 | 30

/** `referrer` is the page on another site that linked here, if any. */
export async function recordPageView(path: string, referrer: string | null): Promise<void> {
  await getApiClient().post('/page-views', { path, referrer })
}

export async function getTraffic(days: TrafficPeriod): Promise<Traffic> {
  const res = await getApiClient().get('/admin/traffic', { params: { days } })
  return TrafficSchema.parse(res.data)
}
