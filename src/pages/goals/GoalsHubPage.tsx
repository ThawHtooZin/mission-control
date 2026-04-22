import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, CalendarRange, Flag, Target } from 'lucide-react'
import {
  formatMonthKey,
  getWeekMondayKey,
  monthKeyLabel,
  todayLocalDate,
  weekKeyLabel,
} from '../../lib/dates'
import {
  readDailyGoals,
  readMonthlyGoals,
  readWeeklyGoals,
} from '../../lib/goalsStorage'

function pct(done: number, total: number): number {
  if (!total) return 0
  return Math.round((done / total) * 100)
}

export function GoalsHubPage() {
  const today = todayLocalDate()
  const week = getWeekMondayKey()
  const month = formatMonthKey()

  const daily = readDailyGoals(today)
  const weekly = readWeeklyGoals(week)
  const monthly = readMonthlyGoals(month)

  const dDone = daily.items.filter((g) => g.completed).length
  const wDone = weekly.items.filter((g) => g.completed).length
  const mDone = monthly.items.filter((g) => g.completed).length

  const upcoming = daily.items.filter(
    (g) => g.reminderEnabled && !g.completed && g.reminderTime,
  )

  const requestNotify = () => {
    if (typeof Notification === 'undefined') return
    void Notification.requestPermission()
  }

  const card = (
    title: string,
    sub: string,
    href: string,
    done: number,
    total: number,
    icon: ReactNode,
  ) => (
    <Link
      to={href}
      className="group rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 ring-1 ring-slate-800/50 transition hover:border-sky-600/40 hover:ring-sky-500/20"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="text-sky-400">{icon}</span>
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            <p className="text-[11px] text-slate-500">{sub}</p>
          </div>
        </div>
        <span className="font-mono text-xs text-slate-400">{pct(done, total)}%</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-900">
        <div
          className="h-full rounded-full bg-linear-to-r from-emerald-600 to-cyan-400 transition-all"
          style={{ width: `${pct(done, total)}%` }}
        />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        {done}/{total} complete
      </p>
    </Link>
  )

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8">
        <div className="flex items-center gap-2 text-slate-50">
          <Target className="h-6 w-6 text-sky-400" />
          <h1 className="text-xl font-semibold tracking-tight">Goals</h1>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Daily, weekly, and monthly targets live here. Daily items can use local-time
          reminders (browser notifications if you allow). Mission plans stay on the
          Mission tab; this is outcome-focused goal tracking.
        </p>
      </header>

      <div className="mb-8 rounded-lg border border-slate-800 bg-slate-900/40 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Browser reminders
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Daily goals with a time set will try a notification at that minute (this
          device, tab can be in background depending on OS).
        </p>
        <button
          type="button"
          onClick={requestNotify}
          className="mt-3 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-600/50"
        >
          {typeof Notification !== 'undefined' && Notification.permission === 'granted'
            ? 'Notifications enabled'
            : typeof Notification !== 'undefined' && Notification.permission === 'denied'
              ? 'Notifications blocked (check browser settings)'
              : 'Enable notifications'}
        </button>
      </div>

      {upcoming.length > 0 && (
        <section className="mb-8 rounded-lg border border-amber-900/40 bg-amber-950/20 px-4 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-amber-200/80 text-amber-200/90">
            Today · scheduled reminders
          </h3>
          <ul className="mt-2 space-y-1 text-sm text-amber-100/90">
            {upcoming.map((g) => (
              <li key={g.id}>
                <span className="font-mono text-xs text-amber-200/70">{g.reminderTime}</span>{' '}
                {g.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {card(
          'Daily',
          today,
          `/goals/daily?d=${encodeURIComponent(today)}`,
          dDone,
          daily.items.length,
          <Calendar className="h-4 w-4" />,
        )}
        {card(
          'Weekly',
          `Week of ${weekKeyLabel(week)}`,
          `/goals/weekly?w=${encodeURIComponent(week)}`,
          wDone,
          weekly.items.length,
          <CalendarRange className="h-4 w-4" />,
        )}
        {card(
          'Monthly',
          monthKeyLabel(month),
          `/goals/monthly?m=${encodeURIComponent(month)}`,
          mDone,
          monthly.items.length,
          <Flag className="h-4 w-4" />,
        )}
      </div>
    </div>
  )
}
