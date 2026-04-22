import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
  formatLocalDate,
  getWeekMondayKey,
  weekKeyLabel,
} from '../../lib/dates'
import { readWeeklyGoals, writeWeeklyGoals } from '../../lib/goalsStorage'
import type { GoalItem } from '../../types/goals'
import { GoalBucketEditor } from '../../components/goals/GoalBucketEditor'

function isWeekKey(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s)
}

function shiftWeekMonday(mondayKey: string, deltaWeeks: number): string {
  const [y, m, d] = mondayKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d + deltaWeeks * 7)
  return formatLocalDate(dt)
}

function WeeklyGoalsEditor({ weekMonday }: { weekMonday: string }) {
  const [items, setItems] = useState<GoalItem[]>(() =>
    readWeeklyGoals(weekMonday).items,
  )

  useEffect(() => {
    writeWeeklyGoals(weekMonday, items)
  }, [weekMonday, items])

  return (
    <GoalBucketEditor
      items={items}
      onChange={setItems}
      showReminders={false}
      emptyHint="No weekly goals yet. What must be true by Sunday?"
    />
  )
}

export function WeeklyGoalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('w') ?? ''
  const weekMonday = isWeekKey(raw) ? raw : getWeekMondayKey()

  useEffect(() => {
    if (raw && !isWeekKey(raw)) {
      setSearchParams({ w: getWeekMondayKey() }, { replace: true })
    }
  }, [raw, setSearchParams])

  const label = useMemo(() => weekKeyLabel(weekMonday), [weekMonday])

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
        <h1 className="text-lg font-semibold text-slate-50">Weekly goals</h1>
        <p className="mt-1 text-sm text-slate-500">
          Week runs Monday–Sunday (local). Use this for sprint or theme outcomes.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSearchParams(
                { w: shiftWeekMonday(weekMonday, -1) },
                { replace: true },
              )
            }
            className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:border-slate-600"
          >
            ← Prev week
          </button>
          <span className="rounded-md border border-slate-800 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-200">
            {label}
          </span>
          <button
            type="button"
            onClick={() =>
              setSearchParams(
                { w: shiftWeekMonday(weekMonday, 1) },
                { replace: true },
              )
            }
            className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:border-slate-600"
          >
            Next week →
          </button>
        </div>
      </header>
      <div className="mt-6">
        <WeeklyGoalsEditor key={weekMonday} weekMonday={weekMonday} />
      </div>
    </div>
  )
}
