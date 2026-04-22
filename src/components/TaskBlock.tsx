import { Draggable } from '@hello-pangea/dnd'
import { Copy, GripVertical, Star, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Task } from '../types/task'
import { useTasks } from '../context/useTasks'

type Props = {
  task: Task
  index: number
  variant: 'source' | 'timeline'
}

function starTone(stars: 1 | 2 | 3) {
  if (stars === 3) {
    return {
      fill: 'text-red-400',
      glow: 'drop-shadow-[0_0_10px_rgba(248,113,113,0.85)]',
      ring: 'ring-red-500/30',
    }
  }
  if (stars === 2) {
    return {
      fill: 'text-amber-400',
      glow: 'drop-shadow-[0_0_10px_rgba(251,191,36,0.75)]',
      ring: 'ring-amber-400/30',
    }
  }
  return {
    fill: 'text-sky-400',
    glow: 'drop-shadow-[0_0_8px_rgba(56,189,248,0.55)]',
    ring: 'ring-sky-500/25',
  }
}

function TimelineNotes({
  taskId,
  initialNotes,
}: {
  taskId: string
  initialNotes: string
}) {
  const { setNotes } = useTasks()
  const [draft, setDraft] = useState(initialNotes)

  return (
    <div>
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        Notes
      </label>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== initialNotes) {
            setNotes(taskId, draft)
          }
        }}
        rows={2}
        className="w-full resize-y rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1.5 text-xs text-slate-200 outline-none ring-0 placeholder:text-slate-600 focus:border-sky-600/60"
        placeholder="Execution notes for this window…"
      />
    </div>
  )
}

function StarRow({ stars }: { stars: 1 | 2 | 3 }) {
  const tone = starTone(stars)
  return (
    <div className="flex items-center gap-0.5" aria-label={`Importance ${stars} of 3`}>
      {([1, 2, 3] as const).map((i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i <= stars ? `${tone.fill} ${tone.glow}` : 'text-slate-600'
          }`}
          strokeWidth={1.5}
          fill={i <= stars ? 'currentColor' : 'none'}
        />
      ))}
    </div>
  )
}

function InteractiveStars({
  stars,
  onChange,
}: {
  stars: 1 | 2 | 3
  onChange: (s: 1 | 2 | 3) => void
}) {
  const tone = starTone(stars)
  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Set importance">
      {([1, 2, 3] as const).map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          className={`rounded p-0.5 ${
            i <= stars ? `${tone.fill} ${tone.glow}` : 'text-slate-600'
          }`}
          aria-label={`Set importance to ${i}`}
        >
          <Star
            className="h-3.5 w-3.5"
            strokeWidth={1.5}
            fill={i <= stars ? 'currentColor' : 'none'}
          />
        </button>
      ))}
    </div>
  )
}

export function TaskBlock({ task, index, variant }: Props) {
  const {
    toggleCompleted,
    addChecklistItem,
    toggleChecklistItem,
    updateChecklistText,
    removeChecklistItem,
    duplicateTaskToTimeline,
    updateTask,
    categories,
    timelineSlots,
  } = useTasks()
  const [draftItem, setDraftItem] = useState('')
  const [dupSlot, setDupSlot] = useState(() => timelineSlots[0]?.id ?? 'Morning')

  const dupTarget = useMemo(() => {
    const first = timelineSlots[0]?.id ?? 'Morning'
    return timelineSlots.some((s) => s.id === dupSlot) ? dupSlot : first
  }, [timelineSlots, dupSlot])

  const tone = useMemo(() => starTone(task.stars), [task.stars])
  const expanded = variant === 'timeline'
  const isSource = variant === 'source'

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <article
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`rounded-lg border border-slate-800/80 bg-slate-950/70 shadow-lg ring-1 ring-inset ${
            tone.ring
          } ${snapshot.isDragging ? 'ring-cyan-400/40 shadow-cyan-500/20' : ''}`}
        >
          <div className="flex gap-2 p-2.5">
            <button
              type="button"
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200"
              aria-label="Drag handle"
              {...provided.dragHandleProps}
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1 text-left">
              {isSource ? (
                <div className="space-y-2">
                  <input
                    value={task.title}
                    onChange={(e) => updateTask(task.id, { title: e.target.value })}
                    className="w-full rounded border border-slate-800 bg-slate-900/80 px-2 py-1 text-sm font-semibold text-slate-100"
                  />
                  <input
                    value={task.subtitle}
                    onChange={(e) =>
                      updateTask(task.id, { subtitle: e.target.value })
                    }
                    placeholder="Subtitle"
                    className="w-full rounded border border-slate-800/60 bg-slate-900/60 px-2 py-1 text-xs text-slate-300"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={task.category}
                      onChange={(e) =>
                        updateTask(task.id, { category: e.target.value })
                      }
                      list={`cat-${task.id}`}
                      className="min-w-0 flex-1 rounded border border-slate-800 bg-slate-900/60 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-slate-300"
                    />
                    <datalist id={`cat-${task.id}`}>
                      {categories.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    <InteractiveStars
                      stars={task.stars}
                      onChange={(s) => updateTask(task.id, { stars: s })}
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-2 border-t border-slate-800/60 pt-2">
                    <label className="flex min-w-0 flex-1 flex-col gap-0.5 text-[10px] text-slate-500">
                      Copy to timeline
                      <select
                        value={dupTarget}
                        onChange={(e) => setDupSlot(e.target.value)}
                        className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                      >
                        {timelineSlots.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label} · {s.hint}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => duplicateTaskToTimeline(task.id, dupTarget)}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-700/50 bg-sky-950/40 px-2 py-1 text-[11px] font-medium text-sky-100 hover:bg-sky-900/40"
                    >
                      <Copy className="h-3 w-3" />
                      Duplicate
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-100">
                        {task.title}
                      </h3>
                      <p className="truncate text-xs text-slate-500">{task.subtitle}</p>
                    </div>
                    <StarRow stars={task.stars} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="rounded border border-slate-800 bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {task.category}
                    </span>
                    {expanded && (
                      <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-400">
                        <input
                          type="checkbox"
                          checked={Boolean(task.completed)}
                          onChange={() => toggleCompleted(task.id)}
                          className="accent-emerald-400"
                        />
                        Done
                      </label>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {expanded && (
            <div className="space-y-2 border-t border-slate-800/80 px-3 pb-3 pt-2">
              <TimelineNotes key={task.id} taskId={task.id} initialNotes={task.notes ?? ''} />
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Checklist
                  </span>
                </div>
                <ul className="space-y-1">
                  {(task.checklist ?? []).map((item) => (
                    <li key={item.id} className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklistItem(task.id, item.id)}
                        className="mt-0.5 accent-sky-500"
                      />
                      <input
                        value={item.text}
                        onChange={(e) =>
                          updateChecklistText(task.id, item.id, e.target.value)
                        }
                        className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-slate-200 outline-none focus:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => removeChecklistItem(task.id, item.id)}
                        className="shrink-0 rounded p-1 text-slate-600 hover:bg-slate-900 hover:text-red-300"
                        aria-label="Remove checklist item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <form
                  className="mt-1.5 flex gap-1"
                  onSubmit={(e) => {
                    e.preventDefault()
                    addChecklistItem(task.id, draftItem)
                    setDraftItem('')
                  }}
                >
                  <input
                    value={draftItem}
                    onChange={(e) => setDraftItem(e.target.value)}
                    placeholder="Add step…"
                    className="min-w-0 flex-1 rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-600/60"
                  />
                  <button
                    type="submit"
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500"
                  >
                    Add
                  </button>
                </form>
              </div>
            </div>
          )}
        </article>
      )}
    </Draggable>
  )
}
