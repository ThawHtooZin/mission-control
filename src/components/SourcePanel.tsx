import { Droppable } from '@hello-pangea/dnd'
import { useMemo } from 'react'
import { Layers } from 'lucide-react'
import { useTasks } from '../context/useTasks'
import { TaskBlock } from './TaskBlock'
import { buildMissionSourcePool } from '../lib/sourcePool'
import { useLayoutMode } from '../hooks/useLayoutMode'

export function SourcePanel() {
  const { tasks, categories, sourceCategoryFilter, setSourceCategoryFilter } =
    useTasks()
  const { isMobileLayout } = useLayoutMode()

  const pool = useMemo(
    () => buildMissionSourcePool(tasks, sourceCategoryFilter),
    [tasks, sourceCategoryFilter],
  )

  const filterPills = ['All', ...categories]

  return (
    <section
      className={`flex min-h-0 flex-1 flex-col bg-slate-950/40 ${
        isMobileLayout
          ? 'max-h-[46vh] min-h-0 min-w-0 max-w-none border-b border-slate-800/80 md:max-h-none'
          : 'min-w-[280px] max-w-md border-r border-slate-800/80'
      }`}
    >
      <header className="shrink-0 border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-200">
          <Layers className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-semibold tracking-wide">Source blocks</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Unassigned pool · sorted by stars (high first). Category filters hide
          non-matches.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {filterPills.map((c) => {
            const active = c === sourceCategoryFilter
            return (
              <button
                key={c}
                type="button"
                onClick={() => setSourceCategoryFilter(c)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  active
                    ? 'border-sky-500/60 bg-sky-500/10 text-sky-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {c}
              </button>
            )
          })}
        </div>
      </header>

      <Droppable droppableId="source">
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`min-h-0 flex-1 overflow-y-auto px-3 py-3 ${
              snapshot.isDraggingOver ? 'bg-sky-500/5' : ''
            }`}
          >
            <div className="flex flex-col gap-2 pb-8">
              {pool.map((task, index) => (
                <TaskBlock key={task.id} task={task} index={index} variant="source" />
              ))}
              {pool.length === 0 && (
                <p className="rounded-md border border-dashed border-slate-800 px-3 py-6 text-center text-xs text-slate-500">
                  {sourceCategoryFilter === 'All'
                    ? 'No unassigned blocks.'
                    : 'No blocks in this category.'}
                </p>
              )}
              {provided.placeholder}
            </div>
          </div>
        )}
      </Droppable>
    </section>
  )
}
