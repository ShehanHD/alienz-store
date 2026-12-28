/** "2026-03-05" → "3/5", for chart axes. */
export function shortDate(v: string | number): string {
  const [, m, d] = String(v).split('-')
  return m && d ? `${Number(m)}/${Number(d)}` : String(v)
}
