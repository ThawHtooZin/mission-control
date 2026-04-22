import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Orbit,
  Sparkles,
  StickyNote,
} from 'lucide-react'
import {
  formatLocalDate,
  formatMonthKey,
  getWeekMondayKey,
  monthKeyLabel,
  weekKeyLabel,
} from '../../lib/dates'
import { useMissionDb } from '../../hooks/useMissionDb'
import {
  loadOrbitNote,
  planActivityInRange,
  upsertOrbitNote,
  type OrbitNote,
  type OrbitScope,
} from '../../db/missionRepos'

type Granularity = 'day' | 'week' | 'month' | 'year'

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

function monthMatrix(year: number, monthIndex: number): (number | null)[] {
  const first = new Date(year, monthIndex, 1)
  const lead = (first.getDay() + 6) % 7
  const total = daysInMonth(year, monthIndex)
  const cells: (number | null)[] = []
  for (let i = 0; i < lead; i++) cells.push(null)
  for (let d = 1; d <= total; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function heatClass(stars: number, count: number): string {
  if (count === 0) return 'bg-slate-900/40 ring-slate-800/60'
  if (stars >= 12) return 'bg-fuchsia-500/35 ring-fuchsia-400/40 shadow-[0_0_24px_rgba(217,70,239,0.25)]'
  if (stars >= 8) return 'bg-violet-500/30 ring-violet-400/35'
  if (stars >= 4) return 'bg-sky-500/25 ring-sky-400/30'
  return 'bg-emerald-500/20 ring-emerald-500/25'
}

const ACCENTS = ['sky', 'violet', 'amber', 'fuchsia', 'emerald'] as const

export function AtlasPage() {
  const missionDb = useMissionDb()
  const [cursor, setCursor] = useState(() => new Date())
  const [granularity, setGranularity] = useState<Granularity>('month')
  const [selectedDay, setSelectedDay] = useState<string>(() =>
    formatLocalDate(new Date()),
  )
  const [orbitDraft, setOrbitDraft] = useState<OrbitNote | null>(null)
  const [orbitOpen, setOrbitOpen] = useState(false)

  const db = missionDb.db

  const period = useMemo(() => {
    const y = cursor.getFullYear()
    if (granularity === 'day') {
      const key = formatLocalDate(cursor)
      return { scope: 'day' as const, key, label: key }
    }
    if (granularity === 'week') {
      const key = getWeekMondayKey(cursor)
      return { scope: 'week' as const, key, label: weekKeyLabel(key) }
    }
    if (granularity === 'month') {
      const key = formatMonthKey(cursor)
      return { scope: 'month' as const, key, label: monthKeyLabel(key) }
    }
    return {
      scope: 'year' as const,
      key: String(y),
      label: String(y),
    }
  }, [cursor, granularity])

  const rangeForHeat = useMemo(() => {
    const y = cursor.getFullYear()
    const m = cursor.getMonth()
    if (granularity === 'year') {
      const from = `${y}-01-01`
      const to = `${y}-12-31`
      return { from, to }
    }
    if (granularity === 'month') {
      const first = `${y}-${pad2(m + 1)}-01`
      const lastD = daysInMonth(y, m)
      const to = `${y}-${pad2(m + 1)}-${pad2(lastD)}`
      return { from: first, to }
    }
    if (granularity === 'week') {
      const mon = parseIsoDate(getWeekMondayKey(cursor))
      const from = formatLocalDate(mon)
      const to = formatLocalDate(addDays(mon, 6))
      return { from, to }
    }
    const d = formatLocalDate(cursor)
    return { from: d, to: d }
  }, [cursor, granularity])

  const heat = useMemo(() => {
    if (!db || !missionDb.ready) {
      return new Map<string, { count: number; stars: number }>()
    }
    return planActivityInRange(db, rangeForHeat.from, rangeForHeat.to)
  }, [db, missionDb.ready, rangeForHeat.from, rangeForHeat.to])

  const openOrbitEditor = useCallback(
    (scope: OrbitScope, periodKey: string) => {
      if (!db) return
      const existing = loadOrbitNote(db, scope, periodKey)
      setOrbitDraft(
        existing ?? {
          scope,
          periodKey,
          title: '',
          body: '',
          accent: 'sky',
          updatedAt: '',
        },
      )
      setOrbitOpen(true)
    },
    [db],
  )

  const saveOrbit = useCallback(() => {
    if (!db || !orbitDraft) return
    upsertOrbitNote(db, orbitDraft)
    void missionDb.persistImmediate()
    setOrbitOpen(false)
  }, [db, orbitDraft, missionDb])

  const bumpCursor = (dir: -1 | 1) => {
    setCursor((prev) => {
      const y = prev.getFullYear()
      const m = prev.getMonth()
      const d = prev.getDate()
      if (granularity === 'day') {
        return addDays(prev, dir)
      }
      if (granularity === 'week') {
        return addDays(prev, dir * 7)
      }
      if (granularity === 'month') {
        return new Date(y, m + dir, 1)
      }
      return new Date(y + dir, m, d)
    })
  }

  const weekDays = useMemo(() => {
    const mon = parseIsoDate(getWeekMondayKey(cursor))
    return Array.from({ length: 7 }, (_, i) => formatLocalDate(addDays(mon, i)))
  }, [cursor])

  const yearMonths = useMemo(() => {
    const y = cursor.getFullYear()
    return Array.from({ length: 12 }, (_, i) => `${y}-${pad2(i + 1)}`)
  }, [cursor])

  const monthCells = useMemo(() => {
    const y = cursor.getFullYear()
    const m = cursor.getMonth()
    return monthMatrix(y, m)
  }, [cursor])

  const weekDayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return (
    <div className="relative min-h-full overflow-hidden bg-slate-950 text-slate-100">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 80% 50% at 20% -10%, rgba(56,189,248,0.22), transparent 55%),
            radial-gradient(ellipse 60% 40% at 100% 0%, rgba(168,85,247,0.18), transparent 50%),
            radial-gradient(ellipse 50% 60% at 50% 100%, rgba(16,185,129,0.12), transparent 45%)
          `,
        }}
      />
      <div className="relative mx-auto max-w-6xl px-4 py-8">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-sky-300/90">
              <Orbit className="h-3.5 w-3.5" />
              Strategic overview
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Atlas
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Zoom across day, week, month, and year. Heat reflects saved Mission
              plans in your local database. Drop into a day to command the timeline.
            </p>
            {!db && missionDb.ready && (
              <p className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100/90">
                Database did not initialize (check network for sql.js WASM). You
                can still browse; metrics stay empty until SQLite loads.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openOrbitEditor(period.scope, period.key)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg shadow-sky-900/10 backdrop-blur hover:border-sky-500/40 hover:text-white"
            >
              <StickyNote className="h-3.5 w-3.5 text-sky-300" />
              Note this {period.scope}
            </button>
            <Link
              to={`/?d=${encodeURIComponent(selectedDay)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-sky-600/50 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-100 ring-1 ring-sky-500/30 backdrop-blur hover:bg-sky-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Open Mission — {selectedDay}
            </Link>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl border border-slate-800/90 bg-slate-900/40 p-1 shadow-inner shadow-black/40 backdrop-blur">
            {(
              [
                ['day', 'Day'],
                ['week', 'Week'],
                ['month', 'Month'],
                ['year', 'Year'],
              ] as const
            ).map(([g, label]) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  granularity === g
                    ? 'bg-slate-100 text-slate-900 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => bumpCursor(-1)}
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:border-slate-600 hover:text-white"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[10rem] text-center text-sm font-medium text-slate-200">
              {period.label}
            </span>
            <button
              type="button"
              onClick={() => bumpCursor(1)}
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:border-slate-600 hover:text-white"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {granularity === 'year' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {yearMonths.map((mk) => {
              const [yy, mm] = mk.split('-').map(Number)
              const from = `${mk}-01`
              const to = `${mk}-${pad2(daysInMonth(yy, (mm ?? 1) - 1))}`
              const slice =
                db && missionDb.ready ? planActivityInRange(db, from, to) : new Map()
              let stars = 0
              let days = 0
              slice.forEach((v) => {
                stars += v.stars
                if (v.count > 0) days += 1
              })
              return (
                <button
                  key={mk}
                  type="button"
                  onClick={() => {
                    setGranularity('month')
                    setCursor(new Date(yy, (mm ?? 1) - 1, 1))
                  }}
                  className={`group relative overflow-hidden rounded-2xl border border-slate-800/80 p-4 text-left transition hover:-translate-y-0.5 hover:border-sky-500/40 ${heatClass(stars, days)}`}
                >
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-400/90">
                    {monthKeyLabel(mk)}
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">
                    {days}
                    <span className="text-sm font-normal text-slate-400">
                      {' '}
                      active days
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {stars}★ load across month
                  </div>
                  <div className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {granularity === 'month' && (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4 shadow-2xl shadow-black/40 backdrop-blur">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-200">
                {monthKeyLabel(formatMonthKey(cursor))}
              </h2>
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                Mon-first grid · click a cell
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {weekDayLabels.map((d) => (
                <div key={d} className="px-1 py-1 text-center">
                  {d}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {monthCells.map((cell, idx) => {
                if (cell == null) {
                  return (
                    <div
                      key={`e-${idx}`}
                      className="aspect-square rounded-xl bg-slate-950/20"
                    />
                  )
                }
                const y = cursor.getFullYear()
                const m = cursor.getMonth()
                const key = `${y}-${pad2(m + 1)}-${pad2(cell)}`
                const stats = heat.get(key) ?? { count: 0, stars: 0 }
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedDay(key)
                      setCursor(parseIsoDate(key))
                    }}
                    className={`flex aspect-square flex-col items-center justify-center rounded-xl border text-xs font-semibold transition hover:scale-[1.03] hover:border-sky-400/50 ${heatClass(stats.stars, stats.count)}`}
                  >
                    <span className="text-sm text-white">{cell}</span>
                    {stats.count > 0 && (
                      <span className="mt-0.5 text-[9px] font-medium text-slate-300/90">
                        {stats.stars}★
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {granularity === 'week' && (
          <div className="grid gap-3 md:grid-cols-7">
            {weekDays.map((day) => {
              const stats = heat.get(day) ?? { count: 0, stars: 0 }
              const dow = parseIsoDate(day).toLocaleDateString(undefined, {
                weekday: 'short',
              })
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    setSelectedDay(day)
                    setCursor(parseIsoDate(day))
                  }}
                  className={`flex min-h-[140px] flex-col rounded-2xl border p-3 text-left transition hover:border-sky-500/40 ${heatClass(stats.stars, stats.count)}`}
                >
                  <div className="text-[10px] font-semibold uppercase text-slate-400">
                    {dow}
                  </div>
                  <div className="mt-1 text-lg font-semibold text-white">{day.slice(8)}</div>
                  <div className="mt-auto text-[11px] text-slate-400">{day}</div>
                  <div className="mt-2 text-xs text-slate-300">
                    {stats.count} blocks · {stats.stars}★
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {granularity === 'day' && (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div
              className={`rounded-3xl border p-8 shadow-2xl ${heatClass(
                heat.get(formatLocalDate(cursor))?.stars ?? 0,
                heat.get(formatLocalDate(cursor))?.count ?? 0,
              )}`}
            >
              <div className="text-xs font-semibold uppercase tracking-widest text-slate-300/80">
                Focus day
              </div>
              <div className="mt-4 text-4xl font-bold tracking-tight text-white">
                {formatLocalDate(cursor)}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-200/90">
                This panel mirrors intensity from your SQLite plan rows. Every
                drag and edit in Mission rewrites explicit ordering so stacks stay
                honest.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={`/?d=${encodeURIComponent(formatLocalDate(cursor))}`}
                  className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-lg hover:bg-slate-100"
                >
                  Enter Mission
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    openOrbitEditor('day', formatLocalDate(cursor))
                  }
                  className="rounded-xl border border-white/30 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10"
                >
                  Day note
                </button>
              </div>
            </div>
            <div className="space-y-4 rounded-3xl border border-slate-800/80 bg-slate-900/40 p-6 backdrop-blur">
              <h3 className="text-sm font-semibold text-slate-200">Orbit log</h3>
              <p className="text-xs leading-relaxed text-slate-500">
                Notes persist in SQLite (`orbit_notes`). Use them as season themes,
                retro bullets, or launch windows.
              </p>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>· Week key = Monday date (local)</li>
                <li>· Month key = YYYY-MM</li>
                <li>· Year key = calendar year</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {orbitOpen && orbitDraft && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">
              Orbit note — {orbitDraft.scope} · {orbitDraft.periodKey}
            </h3>
            <label className="mt-4 block text-xs font-medium text-slate-400">
              Title
              <input
                value={orbitDraft.title}
                onChange={(e) =>
                  setOrbitDraft({ ...orbitDraft, title: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="mt-3 block text-xs font-medium text-slate-400">
              Body
              <textarea
                value={orbitDraft.body}
                onChange={(e) =>
                  setOrbitDraft({ ...orbitDraft, body: e.target.value })
                }
                rows={5}
                className="mt-1 w-full resize-none rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {ACCENTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setOrbitDraft({ ...orbitDraft, accent: a })}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold capitalize ${
                    orbitDraft.accent === a
                      ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                      : 'border-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOrbitOpen(false)}
                className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveOrbit}
                disabled={!db}
                className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
              >
                Save to SQLite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
