import { Plus, Trash2 } from 'lucide-react'
import type { GoalItem } from '../../types/goals'
import { newGoalItem } from '../../lib/goalsStorage'

type Props = {
  items: GoalItem[]
  onChange: (items: GoalItem[]) => void
  showReminders: boolean
  emptyHint: string
}

export function GoalBucketEditor({
  items,
  onChange,
  showReminders,
  emptyHint,
}: Props) {
  const patch = (id: string, patch: Partial<GoalItem>) => {
    onChange(items.map((g) => (g.id === id ? { ...g, ...patch } : g)))
  }

  const remove = (id: string) => {
    onChange(items.filter((g) => g.id !== id))
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => onChange([newGoalItem('New goal'), ...items])}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
      >
        <Plus className="h-3.5 w-3.5" />
        Add goal
      </button>

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-800 px-4 py-8 text-center text-sm text-slate-500">
          {emptyHint}
        </p>
      )}

      <ul className="space-y-3">
        {items.map((g) => (
          <li
            key={g.id}
            className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 ring-1 ring-slate-800/50"
          >
            <div className="flex flex-wrap items-start gap-2">
              <label className="flex shrink-0 cursor-pointer items-center gap-2 pt-1 text-xs text-slate-400">
                <input
                  type="checkbox"
                  checked={g.completed}
                  onChange={() => patch(g.id, { completed: !g.completed })}
                  className="accent-emerald-500"
                />
                Done
              </label>
              <input
                value={g.title}
                onChange={(e) => patch(g.id, { title: e.target.value })}
                className="min-w-0 flex-1 rounded border border-slate-800 bg-slate-900/80 px-2 py-1 text-sm font-medium text-slate-100"
              />
              <button
                type="button"
                onClick={() => remove(g.id)}
                className="shrink-0 rounded border border-slate-800 p-1.5 text-slate-500 hover:border-red-500/40 hover:text-red-300"
                aria-label="Remove goal"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <textarea
              value={g.notes}
              onChange={(e) => patch(g.id, { notes: e.target.value })}
              placeholder="Notes, success criteria…"
              rows={2}
              className="mt-2 w-full resize-y rounded border border-slate-800/80 bg-slate-900/50 px-2 py-1 text-xs text-slate-300"
            />
            {showReminders && (
              <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-slate-800/60 pt-2">
                <label className="flex items-center gap-2 text-[11px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={g.reminderEnabled}
                    onChange={() => {
                      const next = !g.reminderEnabled
                      patch(g.id, {
                        reminderEnabled: next,
                        reminderTime: next ? (g.reminderTime ?? '09:00') : g.reminderTime,
                      })
                    }}
                    className="accent-sky-500"
                  />
                  Remind at (local)
                </label>
                <input
                  type="time"
                  value={g.reminderTime ?? '09:00'}
                  disabled={!g.reminderEnabled}
                  onChange={(e) => patch(g.id, { reminderTime: e.target.value })}
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-200 disabled:opacity-40"
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
