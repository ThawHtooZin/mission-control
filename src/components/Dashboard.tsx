import { useState } from 'react'
import { DragDropContext } from '@hello-pangea/dnd'
import { Activity, Check, Loader2, RefreshCw, Save } from 'lucide-react'
import { notifyMissionPlanRefreshFromLibrary } from '../lib/planStorage'
import { useTasks } from '../context/useTasks'
import { useLayoutMode } from '../hooks/useLayoutMode'
import { SourcePanel } from './SourcePanel'
import { Timeline } from './Timeline'

type Props = {
  onPlanDateChange: (date: string) => void
}

export function Dashboard({ onPlanDateChange }: Props) {
  const {
    onDragEnd,
    loading,
    error,
    dailyGoalPercent,
    assignedStarTotal,
    completedStarTotal,
    tasks,
    planDate,
    savePlanSnapshot,
  } = useTasks()
  const { isMobileLayout } = useLayoutMode()

  const [saveFlash, setSaveFlash] = useState(false)

  const assignedCount = tasks.filter((t) => t.assignedTimeSlot != null).length

  const handleSave = () => {
    savePlanSnapshot()
    setSaveFlash(true)
    window.setTimeout(() => setSaveFlash(false), 1600)
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading plan…
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-6 text-center text-sm text-red-300">
        {error}
      </div>
    )
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex min-h-full flex-col bg-slate-950 text-slate-100">
        <header className="shrink-0 border-b border-slate-800/80 bg-slate-900/40 px-4 py-3">
          <div
            className={`flex gap-4 ${isMobileLayout ? 'flex-col items-stretch' : 'flex-row flex-wrap items-center'}`}
          >
            <div
              className={`flex min-w-0 flex-1 gap-3 ${isMobileLayout ? 'flex-col' : 'flex-row flex-wrap items-center'}`}
            >
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 shrink-0 text-sky-400" />
                <div className="min-w-0">
                  <h1 className="text-base font-semibold tracking-tight text-slate-50">
                    Mission Control
                  </h1>
                  <p className="text-[11px] text-slate-500">
                    {assignedCount} on timeline · {assignedStarTotal}★ scheduled ·{' '}
                    {completedStarTotal}★ done
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="shrink-0 text-slate-500">Day</span>
                <input
                  type="date"
                  value={planDate}
                  onChange={(e) => onPlanDateChange(e.target.value)}
                  className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-200"
                />
              </label>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-medium text-emerald-100 hover:bg-emerald-900/50"
              >
                {saveFlash ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {saveFlash ? 'Saved' : 'Save plan'}
              </button>
              <button
                type="button"
                onClick={() => notifyMissionPlanRefreshFromLibrary()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300 hover:border-sky-600/40 hover:text-sky-100"
                title="Replace source blocks from the Library; keeps timeline tasks"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Resync source
              </button>
            </div>
            <div
              className={`min-w-0 flex-1 ${isMobileLayout ? 'max-w-none' : 'min-w-[200px] max-w-md'}`}
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Daily goal</span>
                <span className="font-mono text-slate-300">
                  {assignedStarTotal ? `${dailyGoalPercent}%` : '—'}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                <div
                  className="h-full rounded-full bg-linear-to-r from-emerald-600 to-cyan-400 transition-[width] duration-300 ease-out"
                  style={{
                    width: `${assignedStarTotal ? dailyGoalPercent : 0}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-[10px] text-slate-600">
                Plans live in SQLite (IndexedDB) with a localStorage mirror; Save
                also logs history and downloads an archive.
              </p>
            </div>
          </div>
        </header>

        <div
          className={`flex min-h-0 flex-1 ${isMobileLayout ? 'flex-col' : 'flex-row'}`}
        >
          <SourcePanel />
          <Timeline />
        </div>
      </div>
    </DragDropContext>
  )
}
