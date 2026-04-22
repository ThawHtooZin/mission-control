import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react'
import type { Task } from '../types/task'
import {
  ensureLibraryTasks,
  getBuiltInSeedTasks,
  notifyMissionPlanRefreshFromLibrary,
  readLibrary,
  writeLibrary,
} from '../lib/planStorage'
import { normalizeLibraryTask } from '../lib/taskModel'
import { useMissionDb } from '../hooks/useMissionDb'
import {
  ensureLibraryHydrated,
  replaceLibraryInDb,
} from '../db/missionRepos'

function emptyTask(): Task {
  return normalizeLibraryTask({
    id: `t-${crypto.randomUUID()}`,
    title: 'New block',
    subtitle: '',
    stars: 2,
    category: 'General',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: [],
  })
}

export function LibraryPage() {
  const missionDb = useMissionDb()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (!missionDb.ready) return

    let cancelled = false
    ;(async () => {
      try {
        let next: Task[]
        if (missionDb.db) {
          next = ensureLibraryHydrated(missionDb.db)
        } else {
          const fromDisk = readLibrary()
          next =
            fromDisk && fromDisk.length > 0
              ? fromDisk
              : ensureLibraryTasks()
        }
        if (!cancelled) {
          setTasks(next.map((t) => normalizeLibraryTask(t)))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
          setHydrated(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [missionDb])

  useEffect(() => {
    if (!hydrated || loading) return
    const normalized = tasks.map((t) => normalizeLibraryTask(t))
    writeLibrary(normalized)
    if (missionDb.db) {
      replaceLibraryInDb(missionDb.db, normalized)
      missionDb.persist()
    }
  }, [tasks, hydrated, loading, missionDb])

  const categories = useMemo(() => {
    const s = new Set<string>()
    for (const t of tasks) s.add(t.category)
    return [...s].sort()
  }, [tasks])

  const updateRow = useCallback((id: string, patch: Partial<Task>) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? normalizeLibraryTask({ ...t, ...patch }) : t,
      ),
    )
  }, [])

  const removeRow = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const resetFromSeed = useCallback(async () => {
    const seed = getBuiltInSeedTasks()
    const normalized = seed.map((t) => normalizeLibraryTask(t))
    writeLibrary(normalized, { bumpMissionSync: true })
    if (missionDb.db) {
      replaceLibraryInDb(missionDb.db, normalized)
      void missionDb.persistImmediate()
    }
    setTasks(normalized)
  }, [missionDb])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
        Loading library…
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-lg font-semibold text-slate-50">Block library</h1>
        <p className="mt-1 text-sm text-slate-500">
          Templates for new days. Edits autosave here. Use “Push to Mission” or
          “Reset built-in blocks” so the Mission tab’s source pool refreshes from
          this library (timeline blocks stay put).
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTasks((prev) => [emptyTask(), ...prev])}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add block
          </button>
          <button
            type="button"
            onClick={() => void resetFromSeed()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:border-amber-500/40 hover:text-amber-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset built-in blocks
          </button>
          <button
            type="button"
            onClick={() => notifyMissionPlanRefreshFromLibrary()}
            className="inline-flex items-center gap-1.5 rounded-md border border-sky-800/80 bg-sky-950/30 px-3 py-1.5 text-xs font-medium text-sky-200 hover:border-sky-600/50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Push to Mission source
          </button>
        </div>
      </header>

      <ul className="space-y-3">
        {tasks.map((t) => (
          <li
            key={t.id}
            className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 ring-1 ring-slate-800/60"
          >
            <div className="flex flex-wrap gap-2">
              <input
                value={t.title}
                onChange={(e) => updateRow(t.id, { title: e.target.value })}
                className="min-w-[140px] flex-1 rounded border border-slate-800 bg-slate-900/80 px-2 py-1 text-sm text-slate-100"
              />
              <button
                type="button"
                onClick={() => removeRow(t.id)}
                className="shrink-0 rounded border border-slate-800 p-1.5 text-slate-500 hover:border-red-500/40 hover:text-red-300"
                aria-label="Remove block"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <input
              value={t.subtitle}
              onChange={(e) => updateRow(t.id, { subtitle: e.target.value })}
              placeholder="Subtitle"
              className="mt-2 w-full rounded border border-slate-800 bg-slate-900/60 px-2 py-1 text-xs text-slate-300"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                value={t.category}
                onChange={(e) => updateRow(t.id, { category: e.target.value })}
                list="library-categories"
                className="min-w-[120px] flex-1 rounded border border-slate-800 bg-slate-900/60 px-2 py-1 text-xs text-slate-300"
              />
              <datalist id="library-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <div className="flex gap-1">
                {([1, 2, 3] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateRow(t.id, { stars: s })}
                    className={`h-8 w-8 rounded border text-xs font-semibold ${
                      t.stars === s
                        ? 'border-sky-500/50 bg-sky-500/10 text-sky-100'
                        : 'border-slate-800 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {s}★
                  </button>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
