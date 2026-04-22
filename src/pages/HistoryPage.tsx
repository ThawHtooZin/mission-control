import { Link } from 'react-router-dom'
import { readHistory } from '../lib/planStorage'

export function HistoryPage() {
  const entries = readHistory()

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-lg font-semibold text-slate-50">Saved history</h1>
      <p className="mt-1 text-sm text-slate-500">
        Each row is a snapshot created from Mission Control with the Save button.
        Open a row to inspect tasks, timeline placement, and completion.
      </p>
      {entries.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-slate-800 px-4 py-8 text-center text-sm text-slate-500">
          No snapshots yet. Save a day plan from the Mission screen.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-800/80 rounded-lg border border-slate-800/80 bg-slate-950/40">
          {entries.map((e) => (
            <li key={`${e.date}-${e.savedAt}`}>
              <Link
                to={`/history/${e.date}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-slate-900/50"
              >
                <div>
                  <div className="font-medium text-slate-200">{e.date}</div>
                  <div className="text-xs text-slate-500">
                    Saved {new Date(e.savedAt).toLocaleString()}
                  </div>
                </div>
                <div className="text-right text-xs text-slate-400">
                  <div>
                    {e.summary.assignedCount} on timeline ·{' '}
                    {e.summary.completedAssignedCount} done
                  </div>
                  <div>
                    {e.summary.completedStars}★ / {e.summary.assignedStars}★
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
