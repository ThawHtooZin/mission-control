import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { todayLocalDate } from '../../lib/dates'
import { readDailyGoals, writeDailyGoals } from '../../lib/goalsStorage'
import type { GoalItem } from '../../types/goals'
import { GoalBucketEditor } from '../../components/goals/GoalBucketEditor'

function isIsoDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s)
}

function DailyGoalsEditor({ date }: { date: string }) {
  const [items, setItems] = useState<GoalItem[]>(() => readDailyGoals(date).items)

  useEffect(() => {
    writeDailyGoals(date, items)
  }, [date, items])

  return (
    <GoalBucketEditor
      items={items}
      onChange={setItems}
      showReminders
      emptyHint="No goals for this day yet. Add one to anchor your focus."
    />
  )
}

export function DailyGoalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('d') ?? ''
  const date = isIsoDate(raw) ? raw : todayLocalDate()

  useEffect(() => {
    if (raw && !isIsoDate(raw)) {
      setSearchParams({ d: todayLocalDate() }, { replace: true })
    }
  }, [raw, setSearchParams])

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
        <h1 className="text-lg font-semibold text-slate-50">Daily goals</h1>
        <p className="mt-1 text-sm text-slate-500">
          Set outcomes for one calendar day. Reminders use your device local time.
        </p>
        <label className="mt-4 flex max-w-xs items-center gap-2 text-xs text-slate-400">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) =>
              setSearchParams({ d: e.target.value }, { replace: true })
            }
            className="flex-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-slate-200"
          />
        </label>
      </header>
      <div className="mt-6">
        <DailyGoalsEditor key={date} date={date} />
      </div>
    </div>
  )
}
