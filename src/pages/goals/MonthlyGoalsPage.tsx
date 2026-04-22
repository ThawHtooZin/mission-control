import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { formatMonthKey, monthKeyLabel } from '../../lib/dates'
import { readMonthlyGoals, writeMonthlyGoals } from '../../lib/goalsStorage'
import type { GoalItem } from '../../types/goals'
import { GoalBucketEditor } from '../../components/goals/GoalBucketEditor'

function isMonthKey(s: string): boolean {
  return /^\d{4}-\d{2}$/.test(s)
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const dt = new Date(y, m - 1 + delta, 1)
  return formatMonthKey(dt)
}

function MonthlyGoalsEditor({ monthKey }: { monthKey: string }) {
  const [items, setItems] = useState<GoalItem[]>(() =>
    readMonthlyGoals(monthKey).items,
  )

  useEffect(() => {
    writeMonthlyGoals(monthKey, items)
  }, [monthKey, items])

  return (
    <GoalBucketEditor
      items={items}
      onChange={setItems}
      showReminders={false}
      emptyHint="No monthly goals yet. What does success look like this month?"
    />
  )
}

export function MonthlyGoalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('m') ?? ''
  const monthKey = isMonthKey(raw) ? raw : formatMonthKey()

  useEffect(() => {
    if (raw && !isMonthKey(raw)) {
      setSearchParams({ m: formatMonthKey() }, { replace: true })
    }
  }, [raw, setSearchParams])

  const label = useMemo(() => monthKeyLabel(monthKey), [monthKey])

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link
        to="/goals"
        className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All goals
      </Link>
      <header className="mt-4">
        <h1 className="text-lg font-semibold text-slate-50">Monthly goals</h1>
        <p className="mt-1 text-sm text-slate-500">
          Bigger outcomes for the calendar month. Check in weekly against these.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSearchParams({ m: shiftMonth(monthKey, -1) }, { replace: true })
            }
            className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:border-slate-600"
          >
            ← Prev month
          </button>
          <span className="rounded-md border border-slate-800 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-200">
            {label}
          </span>
          <button
            type="button"
            onClick={() =>
              setSearchParams({ m: shiftMonth(monthKey, 1) }, { replace: true })
            }
            className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:border-slate-600"
          >
            Next month →
          </button>
        </div>
      </header>
      <div className="mt-6">
        <MonthlyGoalsEditor key={monthKey} monthKey={monthKey} />
      </div>
    </div>
  )
}
