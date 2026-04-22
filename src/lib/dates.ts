/** Local calendar date YYYY-MM-DD */
export function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayLocalDate(): string {
  return formatLocalDate(new Date())
}

/** First day (Monday) of the ISO-style work week in local time, as YYYY-MM-DD. */
export function getWeekMondayKey(d: Date = new Date()): string {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = copy.getDay()
  const diff = dow === 0 ? -6 : 1 - dow
  copy.setDate(copy.getDate() + diff)
  return formatLocalDate(copy)
}

/** Calendar month key YYYY-MM */
export function formatMonthKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

/** Short label for a week key (Monday date). */
export function weekKeyLabel(weekMonday: string): string {
  const [y, m, d] = weekMonday.split('-').map(Number)
  if (!y || !m || !d) return weekMonday
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Short label for month key YYYY-MM */
export function monthKeyLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  if (!y || !m) return monthKey
  const dt = new Date(y, m - 1, 1)
  return dt.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}
