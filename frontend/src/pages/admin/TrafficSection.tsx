import { useEffect, useState } from 'react'
import { Card, Chips, Grid, LineChart, Stack, Stat } from '@shehandon/vcs-ui'
import { getTraffic } from '../../api/traffic'
import type { TrafficPeriod } from '../../api/traffic'
import type { Traffic } from '../../api/schemas/traffic'
import { shortDate } from './shortDate'
import styles from './TrafficSection.module.css'

const PERIODS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
]

interface Row {
  readonly label: string
  readonly count: number
}

function trend(now: number, before: number): number | undefined {
  return before > 0 ? Math.round(((now - before) / before) * 100) : undefined
}

function RankedList({ title, rows, empty }: { readonly title: string; readonly rows: readonly Row[]; readonly empty: string }) {
  return (
    <Card padding="md">
      <h3 className={styles.listTitle}>{title}</h3>
      {rows.length === 0 ? (
        <p className={styles.note}>{empty}</p>
      ) : (
        <ol className={styles.list}>
          {rows.map((row, i) => (
            <li key={i} className={styles.row}>
              <span className={styles.label}>{row.label}</span>
              <span>{row.count}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

/** Visitors, views, top products and sources. Loads on its own, so a failure leaves the dashboard usable. */
export function TrafficSection() {
  const [days, setDays] = useState<TrafficPeriod>(7)
  const [data, setData] = useState<Traffic | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setFailed(false)
    getTraffic(days)
      .then((result) => {
        if (active) setData(result)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [days])

  return (
    <section aria-labelledby="traffic-title" className={styles.section}>
      <Stack direction="row" align="center" justify="between" wrap gap="4" className={styles.header}>
        <h2 id="traffic-title" className={styles.title}>Traffic</h2>
        <Chips
          mode="single"
          aria-label="Period"
          options={PERIODS}
          value={[String(days)]}
          onChange={([next]) => {
            if (next) setDays(next === '30' ? 30 : 7)
          }}
        />
      </Stack>

      {failed && <p role="alert" className={styles.error}>Failed to load traffic. Please try again.</p>}
      {!failed && !data && <p role="status" className={styles.note}>Loading traffic…</p>}

      {!failed && data && (
        <Stack direction="column" gap="6">
          <Grid columns={{ base: 1, md: 2 }} gap="6">
            <Card padding="md">
              <Stat label="Visitors" value={data.totals.visitors} trend={trend(data.totals.visitors, data.previous.visitors)} sublabel="Each person counts once a day" size="lg" />
            </Card>
            <Card padding="md">
              <Stat label="Page views" value={data.totals.views} trend={trend(data.totals.views, data.previous.views)} sublabel="Compared with the period before" size="lg" />
            </Card>
          </Grid>
          <Card padding="md">
            <LineChart
              data={data.daily.map((d) => ({ day: shortDate(d.date), visitors: d.visitors, views: d.views }))}
              xKey="day"
              series={[{ key: 'visitors', label: 'Visitors' }, { key: 'views', label: 'Page views' }]}
              colors={['var(--brand-espresso)', 'var(--brand-champagne)']}
              height={220}
              legend="top"
              tooltip
              grid={{ y: true }}
              yAxis={{ tickFormat: (v) => (Number.isInteger(Number(v)) ? String(v) : '') }}
              aria-label={`Visitors and page views over the last ${days} days`}
            />
          </Card>
          <Grid columns={{ base: 1, md: 3 }} gap="6">
            <RankedList title="Most viewed products" empty="No product views yet." rows={data.top_products.map((p) => ({ label: p.name, count: p.views }))} />
            <RankedList title="Where visitors came from" empty="No visitors yet." rows={data.sources.map((s) => ({ label: s.host ?? 'Direct or unknown', count: s.visitors }))} />
            <RankedList
              title="Devices"
              empty="No visitors yet."
              rows={[
                { label: 'Phone', count: data.devices.mobile },
                { label: 'Computer', count: data.devices.desktop },
                { label: 'Tablet', count: data.devices.tablet },
              ].filter((row) => row.count > 0)}
            />
          </Grid>
        </Stack>
      )}
    </section>
  )
}
