import { Droppable } from '@hello-pangea/dnd'
import { Clock3 } from 'lucide-react'
import type { TimelinePreset } from '../types/task'
import { useTasks } from '../context/useTasks'
import type { SlotDefinition } from '../lib/slotPresets'
import { TaskBlock } from './TaskBlock'
import { useLayoutMode } from '../hooks/useLayoutMode'

function SlotColumn({ def }: { def: SlotDefinition }) {
  const { tasks } = useTasks()
  const columnTasks = tasks.filter((t) => t.assignedTimeSlot === def.id)

  return (
    <Droppable droppableId={def.id}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.droppableProps}
          className={`flex min-h-0 min-w-0 flex-1 flex-col rounded-lg border border-slate-800/80 bg-slate-950/35 ${
            snapshot.isDraggingOver ? 'border-sky-500/40 bg-sky-500/5' : ''
          }`}
        >
          <div
            className={`shrink-0 border-b border-slate-800/80 bg-linear-to-r px-3 py-2 ${def.accent}`}
          >
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-200">
                {def.label}
              </h3>
              <span className="text-[10px] leading-tight text-slate-400 sm:text-slate-500">
                {def.hint}
              </span>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
            <div className="flex flex-col gap-2 pb-8">
              {columnTasks.map((task, index) => (
                <TaskBlock key={task.id} task={task} index={index} variant="timeline" />
              ))}
              {columnTasks.length === 0 && (
                <p className="rounded-md border border-dashed border-slate-800/80 px-2 py-6 text-center text-[11px] text-slate-600">
                  Drop blocks here
                </p>
              )}
              {provided.placeholder}
            </div>
          </div>
        </div>
      )}
    </Droppable>
  )
}

function gridClassForCount(n: number, mobile: boolean): string {
  if (mobile) return 'grid-cols-1'
  if (n === 2) return 'grid-cols-1 sm:grid-cols-2'
  if (n === 3) return 'grid-cols-1 sm:grid-cols-3'
  return 'grid-cols-2 lg:grid-cols-4'
}

export function Timeline() {
  const { timelinePreset, setTimelinePreset, timelineSlots } = useTasks()
  const { isMobileLayout } = useLayoutMode()
  const n = timelineSlots.length

  return (
    <section className="flex min-h-0 min-w-0 flex-[1.6] flex-col bg-slate-950/20">
      <header className="shrink-0 border-b border-slate-800/80 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-200">
            <Clock3 className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold tracking-wide">Daily timeline</h2>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="shrink-0 text-slate-500">Sections</span>
            <select
              value={timelinePreset}
              onChange={(e) =>
                setTimelinePreset(e.target.value as TimelinePreset)
              }
              className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              <option value="four">4 · 9 AM–12 PM, 12–5, 5–9, 9 PM–9 AM</option>
              <option value="three">3 · Early / Mid / Late</option>
              <option value="two">2 · Day / Off</option>
            </select>
          </label>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Times in 12-hour format. Changing layout remaps blocks via a shared day
          model (timeline tasks may move column).
        </p>
      </header>
      <div
        className={`grid min-h-0 flex-1 gap-2 p-3 ${gridClassForCount(n, isMobileLayout)}`}
      >
        {timelineSlots.map((def) => (
          <SlotColumn key={def.id} def={def} />
        ))}
      </div>
    </section>
  )
}
