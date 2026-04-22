import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import type { TimelinePreset } from '../types/task'
import { readHistory, readPlan } from '../lib/planStorage'
import { getSlotDefinitions } from '../lib/slotPresets'
import { normalizeTask } from '../lib/taskModel'

export function HistoryDetailPage() {
  const { date = '' } = useParams()

  const plan = date ? readPlan(date) : undefined
  const tasks = useMemo(
    () => (plan?.tasks ?? []).map(normalizeTask),
    [plan?.tasks],
  )

  const recentSaves = useMemo(
    () => readHistory().filter((e) => e.date === date).slice(0, 8),
    [date],
  )

  const preset = (plan?.timelinePreset ?? 'four') as TimelinePreset
  const slotDefs = useMemo(() => getSlotDefinitions(preset), [preset])

  const source = tasks.filter((t) => t.assignedTimeSlot == null)
  const slots = useMemo(() => {
    const m = new Map<string, typeof tasks>()
    for (const d of slotDefs) {
      m.set(d.id, tasks.filter((t) => t.assignedTimeSlot === d.id))
    }
    return m
  }, [tasks, slotDefs])

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return (
      <div className="px-4 py-8 text-sm text-red-300">Invalid date in URL.</div>
    )
  }

  if (!plan) {
    return (
      <div className="px-4 py-8">
        <Link
          to="/history"
          className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to history
        </Link>
        <p className="mt-4 text-sm text-slate-500">
          No stored plan for {date}. Open Mission for that day and save once, or
          work the day to create autosaved data.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <Link
        to="/history"
        className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        History
      </Link>
      <header className="mt-4">
        <h1 className="text-lg font-semibold text-slate-50">Plan · {date}</h1>
        <p className="mt-1 text-xs text-slate-500">
          Layout: {preset === 'four' ? '4 sections' : preset === 'three' ? '3 sections' : '2 sections'}
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Last plan update in storage:{' '}
          {new Date(plan.updatedAt).toLocaleString()}
        </p>
        {recentSaves.length > 0 && (
          <div className="mt-3 rounded border border-slate-800/80 bg-slate-900/30 px-3 py-2">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Save log (this device)
            </div>
            <ul className="mt-1 space-y-1 text-[11px] text-slate-400">
              {recentSaves.map((e) => (
                <li key={e.savedAt}>
                  {new Date(e.savedAt).toLocaleString()} ·{' '}
                  {e.summary.completedAssignedCount}/{e.summary.assignedCount} done
                  · {e.summary.completedStars}★ / {e.summary.assignedStars}★
                </li>
              ))}
            </ul>
          </div>
        )}
      </header>

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Source pool
        </h2>
        <ul className="mt-2 space-y-2">
          {source.map((t) => (
            <li
              key={t.id}
              className="rounded border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-sm text-slate-200"
            >
              {t.title}{' '}
              <span className="text-xs text-slate-500">· {t.category}</span>
            </li>
          ))}
          {source.length === 0 && (
            <li className="text-xs text-slate-600">Empty</li>
          )}
        </ul>
      </section>

      <section
        className={`mt-6 grid gap-4 ${
          slotDefs.length === 2
            ? 'sm:grid-cols-2'
            : slotDefs.length === 3
              ? 'sm:grid-cols-3'
              : 'sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {slotDefs.map((def) => (
          <div key={def.id}>
            <h3 className="text-xs font-semibold uppercase text-slate-400">
              {def.label}
            </h3>
            <p className="text-[10px] text-slate-600">{def.hint}</p>
            <ul className="mt-2 space-y-2">
              {(slots.get(def.id) ?? []).map((t) => (
                <li
                  key={t.id}
                  className="rounded border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-sm"
                >
                  <div className="text-slate-200">{t.title}</div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-500">
                    <span>{t.stars}★</span>
                    {t.completed ? (
                      <span className="text-emerald-400">Done</span>
                    ) : (
                      <span>Open</span>
                    )}
                  </div>
                </li>
              ))}
              {(slots.get(def.id) ?? []).length === 0 && (
                <li className="text-xs text-slate-600">—</li>
              )}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}
