import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { DropResult } from '@hello-pangea/dnd'
import { TaskContext, type TaskContextValue } from './tasks-context'
import type { DroppableId, Task, TimelinePreset } from '../types/task'
import {
  appendHistory,
  cloneTasksWithNewIds,
  downloadPlanArchive,
  LIBRARY_CHANGED_EVENT,
  LIBRARY_SYNC_TOKEN_KEY,
  mergePlanSourceFromLibraryWithLib,
  migrateLegacyIfNeeded,
  readLibrary,
  readLibrarySyncToken,
  readPlan,
  summarizePlan,
  writePlan,
  ensureLibraryTasks,
  getBuiltInSeedTasks,
} from '../lib/planStorage'
import {
  ensureLibraryHydrated,
  loadLibraryTasksFromDb,
  loadPlanFromDb,
  replacePlanInDb,
} from '../db/missionRepos'
import { useMissionDb } from '../hooks/useMissionDb'
import {
  coerceTaskAssignedSlot,
  getSlotDefinitions,
  getSlotIds,
  migrateTasksBetweenPresets,
} from '../lib/slotPresets'
import { buildMissionSourcePool } from '../lib/sourcePool'
import {
  canonicalize,
  mergePartition,
  normalizeTask,
  partition,
} from '../lib/taskModel'

function loadSeedTasks(): Task[] {
  return canonicalize(getBuiltInSeedTasks().map(normalizeTask), getSlotIds('four'))
}

export function TaskProvider({
  planDate,
  children,
}: {
  planDate: string
  children: ReactNode
}) {
  const missionDb = useMissionDb()
  const [tasks, setTasks] = useState<Task[]>([])
  const [timelinePreset, setTimelinePreset] = useState<TimelinePreset>('four')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sourceCategoryFilter, setSourceCategoryFilter] = useState('All')

  const timelinePresetRef = useRef(timelinePreset)
  const missionDbRef = useRef(missionDb.db)
  const sourceCategoryFilterRef = useRef(sourceCategoryFilter)

  useEffect(() => {
    sourceCategoryFilterRef.current = sourceCategoryFilter
  }, [sourceCategoryFilter])

  useEffect(() => {
    missionDbRef.current = missionDb.db
  }, [missionDb.db])

  const slotIds = useMemo(() => getSlotIds(timelinePreset), [timelinePreset])
  const timelineSlots = useMemo(
    () => getSlotDefinitions(timelinePreset),
    [timelinePreset],
  )

  useEffect(() => {
    if (!missionDb.ready) return

    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        migrateLegacyIfNeeded()
        const db = missionDb.db

        if (db) {
          let fromDb = loadPlanFromDb(db, planDate)
          if (!fromDb) {
            const stored = readPlan(planDate)
            if (stored) {
              replacePlanInDb(
                db,
                planDate,
                stored.tasks,
                stored.timelinePreset ?? 'four',
                { librarySyncToken: stored.librarySyncToken },
              )
              missionDb.persist()
              fromDb = loadPlanFromDb(db, planDate)
            }
          }

          if (fromDb) {
            const preset = (fromDb.timelinePreset ?? 'four') as TimelinePreset
            const ids = getSlotIds(preset)
            if (!cancelled) setTimelinePreset(preset)
            const syncToken = readLibrarySyncToken()
            let list = fromDb.tasks.map((raw) => {
              const n = normalizeTask(raw)
              return {
                ...n,
                assignedTimeSlot: coerceTaskAssignedSlot(
                  n.assignedTimeSlot,
                  preset,
                ),
              }
            })
            const libRows = loadLibraryTasksFromDb(db)
            const libForMerge =
              libRows.length > 0 ? libRows : readLibrary() ?? []
            if (syncToken && fromDb.librarySyncToken !== syncToken) {
              list = mergePlanSourceFromLibraryWithLib(list, ids, libForMerge)
              replacePlanInDb(db, planDate, list, preset, {
                librarySyncToken: syncToken,
              })
              writePlan(planDate, list, {
                librarySyncToken: syncToken,
                timelinePreset: preset,
              })
              missionDb.persist()
            }
            if (!cancelled) {
              setTasks(canonicalize(list, ids))
            }
          } else {
            const lib = ensureLibraryHydrated(db)
            const preset = 'four' as TimelinePreset
            const ids = getSlotIds(preset)
            if (!cancelled) setTimelinePreset(preset)
            const fresh = cloneTasksWithNewIds(lib.map(normalizeTask))
            const ordered = canonicalize(fresh, ids)
            if (!cancelled) {
              setTasks(ordered)
              writePlan(planDate, ordered, { timelinePreset: preset })
              replacePlanInDb(db, planDate, ordered, preset)
              missionDb.persist()
            }
          }
        } else {
          const stored = readPlan(planDate)
          const preset = (stored?.timelinePreset ?? 'four') as TimelinePreset
          const ids = getSlotIds(preset)
          if (!cancelled) setTimelinePreset(preset)

          if (stored) {
            const syncToken = readLibrarySyncToken()
            let list = stored.tasks.map((raw) => {
              const n = normalizeTask(raw)
              return {
                ...n,
                assignedTimeSlot: coerceTaskAssignedSlot(
                  n.assignedTimeSlot,
                  preset,
                ),
              }
            })
            if (syncToken && stored.librarySyncToken !== syncToken) {
              list = mergePlanSourceFromLibraryWithLib(
                list,
                ids,
                readLibrary() ?? [],
              )
              writePlan(planDate, list, {
                librarySyncToken: syncToken,
                timelinePreset: preset,
              })
            }
            if (!cancelled) {
              setTasks(canonicalize(list, ids))
            }
          } else {
            const lib = ensureLibraryTasks()
            const fresh = cloneTasksWithNewIds(lib.map(normalizeTask))
            const ordered = canonicalize(fresh, ids)
            if (!cancelled) {
              setTasks(ordered)
              writePlan(planDate, ordered, { timelinePreset: preset })
            }
          }
        }
      } catch (e) {
        if (!cancelled) {
          try {
            const seed = loadSeedTasks()
            setTimelinePreset('four')
            setTasks(seed)
            writePlan(planDate, seed, { timelinePreset: 'four' })
            if (missionDb.db) {
              replacePlanInDb(missionDb.db, planDate, seed, 'four')
              missionDb.persist()
            }
          } catch {
            setError(e instanceof Error ? e.message : 'Load failed')
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [planDate, missionDb])

  useEffect(() => {
    timelinePresetRef.current = timelinePreset
  }, [timelinePreset])

  useEffect(() => {
    if (loading) return

    const applyLibraryToSource = () => {
      setTasks((prev) => {
        const token = readLibrarySyncToken()
        if (!token) return prev
        const ids = getSlotIds(timelinePresetRef.current)
        const d = missionDbRef.current
        const lib = d ? loadLibraryTasksFromDb(d) : readLibrary() ?? []
        const merged = mergePlanSourceFromLibraryWithLib(prev, ids, lib)
        writePlan(planDate, merged, {
          librarySyncToken: token,
          timelinePreset: timelinePresetRef.current,
        })
        if (d) {
          replacePlanInDb(d, planDate, merged, timelinePresetRef.current, {
            librarySyncToken: token,
          })
          missionDb.persist()
        }
        return merged
      })
    }

    window.addEventListener(LIBRARY_CHANGED_EVENT, applyLibraryToSource)
    const onStorage = (e: StorageEvent) => {
      if (e.key === LIBRARY_SYNC_TOKEN_KEY) {
        applyLibraryToSource()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(LIBRARY_CHANGED_EVENT, applyLibraryToSource)
      window.removeEventListener('storage', onStorage)
    }
  }, [loading, planDate, missionDb])

  useEffect(() => {
    if (loading) return
    if (error && tasks.length === 0) return
    writePlan(planDate, tasks, { timelinePreset })
    if (missionDb.db) {
      replacePlanInDb(missionDb.db, planDate, tasks, timelinePreset)
      missionDb.persist()
    }
  }, [tasks, planDate, loading, error, timelinePreset, missionDb])

  const setTimelinePresetSafe = useCallback((next: TimelinePreset) => {
    if (next === timelinePreset) return
    setTimelinePreset(next)
    setTasks((prev) =>
      canonicalize(
        migrateTasksBetweenPresets(prev, timelinePreset, next),
        getSlotIds(next),
      ),
    )
  }, [timelinePreset])

  const metrics = useMemo(() => {
    const assigned = tasks.filter((t) => t.assignedTimeSlot != null)
    const assignedStarTotal = assigned.reduce((s, t) => s + t.stars, 0)
    const completedStarTotal = assigned
      .filter((t) => t.completed)
      .reduce((s, t) => s + t.stars, 0)
    const dailyGoalPercent =
      assignedStarTotal === 0
        ? 0
        : Math.round((completedStarTotal / assignedStarTotal) * 100)
    return { assignedStarTotal, completedStarTotal, dailyGoalPercent }
  }, [tasks])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const t of tasks) set.add(t.category)
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [tasks])

  const onDragEnd = useCallback((result: DropResult) => {
    const { destination, source, draggableId } = result
    if (!destination) return
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return
    }

    setTasks((prev) => {
      const ids = getSlotIds(timelinePresetRef.current)
      const cat = sourceCategoryFilterRef.current
      const moved = prev.find((t) => t.id === draggableId)
      if (!moved) return prev

      const fromKey = source.droppableId as DroppableId
      const toKey = destination.droppableId as DroppableId

      const listForDroppable = (key: DroppableId): Task[] => {
        if (key === 'source') return [...buildMissionSourcePool(prev, cat)]
        return [...(partition(prev, ids).get(key) ?? [])]
      }

      const fromList = listForDroppable(fromKey)
      const toList =
        fromKey === toKey ? fromList : listForDroppable(toKey)

      const fromIdx = fromList.findIndex((t) => t.id === moved.id)
      if (fromIdx < 0) return prev
      fromList.splice(fromIdx, 1)

      const nextSlot: string | null =
        toKey === 'source' ? null : (toKey as string)
      const updatedMoved = normalizeTask({
        ...moved,
        assignedTimeSlot: nextSlot,
      })

      if (fromKey === toKey) {
        fromList.splice(destination.index, 0, updatedMoved)
      } else {
        toList.splice(destination.index, 0, updatedMoved)
      }

      const poolAtDrag = buildMissionSourcePool(prev, cat)
      const poolIds = new Set(poolAtDrag.map((t) => t.id))
      const hiddenUnassigned = prev.filter(
        (t) => t.assignedTimeSlot == null && !poolIds.has(t.id),
      )

      let newPoolOrdered: Task[]
      if (fromKey === 'source' && toKey === 'source') {
        newPoolOrdered = fromList
      } else if (fromKey === 'source') {
        newPoolOrdered = fromList
      } else {
        newPoolOrdered = toList
      }

      const newSourceFull =
        fromKey === 'source' || toKey === 'source'
          ? [...hiddenUnassigned, ...newPoolOrdered]
          : prev.filter((t) => t.assignedTimeSlot == null)

      const newParts = new Map<DroppableId, Task[]>()
      newParts.set('source', newSourceFull)

      for (const sid of ids) {
        if (fromKey === toKey && String(fromKey) === sid) {
          newParts.set(sid, fromList)
        } else if (String(fromKey) === sid && fromKey !== toKey) {
          newParts.set(sid, fromList)
        } else if (String(toKey) === sid && fromKey !== toKey) {
          newParts.set(sid, toList)
        } else {
          newParts.set(
            sid,
            (partition(prev, ids).get(sid) ?? []).filter((t) => t.id !== moved.id),
          )
        }
      }

      return mergePartition(newParts, ids)
    })
  }, [])

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      setTasks((prev) =>
        canonicalize(
          prev.map((t) =>
            t.id === id ? normalizeTask({ ...t, ...patch }) : t,
          ),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const addTask = useCallback(
    (input: Omit<Task, 'id' | 'assignedTimeSlot'> & { id?: string }) => {
      const id = input.id ?? `t-${crypto.randomUUID()}`
      const task: Task = normalizeTask({
        id,
        title: input.title,
        subtitle: input.subtitle,
        stars: input.stars,
        category: input.category,
        assignedTimeSlot: null,
        completed: input.completed ?? false,
        notes: input.notes ?? '',
        checklist: input.checklist ?? [],
      })
      setTasks((prev) => canonicalize([task, ...prev], slotIds))
    },
    [slotIds],
  )

  const removeTask = useCallback(
    (id: string) => {
      setTasks((prev) =>
        canonicalize(
          prev.filter((t) => t.id !== id),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const setNotes = useCallback(
    (id: string, notes: string) => {
      updateTask(id, { notes })
    },
    [updateTask],
  )

  const toggleCompleted = useCallback(
    (id: string) => {
      setTasks((prev) =>
        canonicalize(
          prev.map((t) =>
            t.id === id ? { ...t, completed: !t.completed } : t,
          ),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const addChecklistItem = useCallback(
    (id: string, text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      setTasks((prev) =>
        canonicalize(
          prev.map((t) => {
            if (t.id !== id) return t
            const checklist = [...(t.checklist ?? [])]
            checklist.push({
              id: `c-${crypto.randomUUID()}`,
              text: trimmed,
              done: false,
            })
            return { ...t, checklist }
          }),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const toggleChecklistItem = useCallback(
    (taskId: string, itemId: string) => {
      setTasks((prev) =>
        canonicalize(
          prev.map((t) => {
            if (t.id !== taskId) return t
            const checklist = (t.checklist ?? []).map((c) =>
              c.id === itemId ? { ...c, done: !c.done } : c,
            )
            return { ...t, checklist }
          }),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const updateChecklistText = useCallback(
    (taskId: string, itemId: string, text: string) => {
      setTasks((prev) =>
        canonicalize(
          prev.map((t) => {
            if (t.id !== taskId) return t
            const checklist = (t.checklist ?? []).map((c) =>
              c.id === itemId ? { ...c, text } : c,
            )
            return { ...t, checklist }
          }),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const removeChecklistItem = useCallback(
    (taskId: string, itemId: string) => {
      setTasks((prev) =>
        canonicalize(
          prev.map((t) => {
            if (t.id !== taskId) return t
            const checklist = (t.checklist ?? []).filter((c) => c.id !== itemId)
            return { ...t, checklist }
          }),
          slotIds,
        ),
      )
    },
    [slotIds],
  )

  const duplicateTaskToTimeline = useCallback(
    (id: string, slot: string) => {
      setTasks((prev) => {
        const ids = getSlotIds(timelinePresetRef.current)
        const original = prev.find((t) => t.id === id)
        if (!original) return prev
        const parts = partition(prev, ids)
        const slotList = [...(parts.get(slot) ?? [])]
        const copy = normalizeTask({
          ...original,
          id: `t-${crypto.randomUUID()}`,
          assignedTimeSlot: slot,
          completed: false,
          notes: '',
          checklist: [],
        })
        slotList.push(copy)
        parts.set(slot, slotList)
        return mergePartition(parts, ids)
      })
    },
    [],
  )

  const savePlanSnapshot = useCallback(() => {
    const savedAt = new Date().toISOString()
    writePlan(planDate, tasks, { timelinePreset })
    if (missionDb.db) {
      replacePlanInDb(missionDb.db, planDate, tasks, timelinePreset)
      void missionDb.persistImmediate()
    }
    appendHistory({
      date: planDate,
      savedAt,
      summary: summarizePlan(tasks),
    })
    downloadPlanArchive(planDate, savedAt, tasks)
    return savedAt
  }, [planDate, tasks, timelinePreset, missionDb])

  const value: TaskContextValue = {
    planDate,
    tasks,
    timelinePreset,
    setTimelinePreset: setTimelinePresetSafe,
    timelineSlots,
    loading,
    error,
    assignedStarTotal: metrics.assignedStarTotal,
    completedStarTotal: metrics.completedStarTotal,
    dailyGoalPercent: metrics.dailyGoalPercent,
    categories,
    sourceCategoryFilter,
    setSourceCategoryFilter,
    onDragEnd,
    updateTask,
    addTask,
    removeTask,
    setNotes,
    toggleCompleted,
    addChecklistItem,
    toggleChecklistItem,
    updateChecklistText,
    removeChecklistItem,
    duplicateTaskToTimeline,
    savePlanSnapshot,
  }

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>
}
