import type { Task, TimelinePreset } from '../types/task'
import { getBuiltInSeedTasks } from '../data/builtInSeedTasks'
import { formatLocalDate } from './dates'
import { canonicalize, normalizeTask } from './taskModel'

export { getBuiltInSeedTasks }

const LEGACY_TASKS_KEY = 'mission-control:tasks-v1'
export const LIBRARY_KEY = 'mission-control:library-v1'
const HISTORY_KEY = 'mission-control:history-v1'

/** Bumped when the library should overwrite Mission source blocks for open plans. */
export const LIBRARY_SYNC_TOKEN_KEY = 'mission-control:library-sync-token'

export const LIBRARY_CHANGED_EVENT = 'mission-control:library-changed'

export function readLibrarySyncToken(): string | undefined {
  return localStorage.getItem(LIBRARY_SYNC_TOKEN_KEY) ?? undefined
}

export function bumpLibrarySyncToken(): string {
  const token = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  localStorage.setItem(LIBRARY_SYNC_TOKEN_KEY, token)
  return token
}

/** Call after library edits that should refresh Mission’s source pool (same tab). */
export function notifyMissionPlanRefreshFromLibrary(): void {
  bumpLibrarySyncToken()
  window.dispatchEvent(new CustomEvent(LIBRARY_CHANGED_EVENT))
}

export function planStorageKey(date: string): string {
  return `mission-control:plan:${date}`
}

export type PlanFile = {
  date: string
  updatedAt: string
  tasks: Task[]
  /** Last library sync applied to this plan (see LIBRARY_SYNC_TOKEN_KEY). */
  librarySyncToken?: string
  /** Timeline column layout (2 / 3 / 4 sections). */
  timelinePreset?: TimelinePreset
}

export type PlanSnapshotSummary = {
  taskCount: number
  assignedCount: number
  completedAssignedCount: number
  completedStars: number
  assignedStars: number
}

export type HistoryEntry = {
  date: string
  savedAt: string
  summary: PlanSnapshotSummary
}

function safeParse<T>(raw: string | null): T | undefined {
  if (!raw) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

export function migrateLegacyIfNeeded(): void {
  const legacy = localStorage.getItem(LEGACY_TASKS_KEY)
  if (!legacy) return
  const parsed = safeParse<{ tasks?: Task[] }>(legacy)
  const tasks = parsed?.tasks
  if (!tasks?.length) return

  const today = formatLocalDate(new Date())
  if (!localStorage.getItem(planStorageKey(today))) {
    const payload: PlanFile = {
      date: today,
      updatedAt: new Date().toISOString(),
      tasks,
    }
    localStorage.setItem(planStorageKey(today), JSON.stringify(payload))
  }
  if (!localStorage.getItem(LIBRARY_KEY)) {
    localStorage.setItem(
      LIBRARY_KEY,
      JSON.stringify({ tasks: tasks.map((t) => ({ ...t })) }),
    )
  }
}

export function readPlan(date: string): PlanFile | undefined {
  const raw = localStorage.getItem(planStorageKey(date))
  if (raw == null) return undefined
  const data = safeParse<PlanFile>(raw)
  if (!data || !Array.isArray(data.tasks)) return undefined
  return {
    date: data.date ?? date,
    updatedAt: data.updatedAt ?? new Date().toISOString(),
    tasks: data.tasks,
    librarySyncToken: data.librarySyncToken,
    timelinePreset: data.timelinePreset,
  }
}

export function writePlan(
  date: string,
  tasks: Task[],
  opts?: { librarySyncToken?: string | null; timelinePreset?: TimelinePreset },
): void {
  const prev = readPlan(date)
  const librarySyncToken =
    opts && 'librarySyncToken' in opts
      ? opts.librarySyncToken ?? undefined
      : prev?.librarySyncToken
  const timelinePreset =
    opts?.timelinePreset ?? prev?.timelinePreset ?? 'four'
  const payload: PlanFile = {
    date,
    updatedAt: new Date().toISOString(),
    tasks,
    timelinePreset,
    ...(librarySyncToken ? { librarySyncToken } : {}),
  }
  localStorage.setItem(planStorageKey(date), JSON.stringify(payload))
}

export function readLibrary(): Task[] | undefined {
  const data = safeParse<{ tasks?: Task[] }>(localStorage.getItem(LIBRARY_KEY))
  if (!data || !Array.isArray(data.tasks)) return undefined
  return data.tasks
}

export function writeLibrary(
  tasks: Task[],
  options?: { bumpMissionSync?: boolean },
): void {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify({ tasks }))
  if (options?.bumpMissionSync) {
    bumpLibrarySyncToken()
    window.dispatchEvent(new CustomEvent(LIBRARY_CHANGED_EVENT))
  }
}

/** Ensure library has tasks (built-in seed if empty; no network). */
export function ensureLibraryTasks(): Task[] {
  const existing = readLibrary()
  if (existing && existing.length > 0) return existing
  const seed = getBuiltInSeedTasks()
  writeLibrary(seed, { bumpMissionSync: false })
  return seed
}

export function cloneTasksWithNewIds(tasks: Task[]): Task[] {
  return tasks.map((t) => ({
    ...t,
    id: `t-${crypto.randomUUID()}`,
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: [],
  }))
}

/**
 * Replace unassigned tasks with fresh clones from the library; keep timeline tasks.
 */
export function mergePlanSourceFromLibraryWithLib(
  tasks: Task[],
  slotIds: string[],
  lib: Task[] | undefined,
): Task[] {
  if (!lib?.length) return tasks
  const slotted = tasks.filter((t) => t.assignedTimeSlot != null)
  const freshSource = cloneTasksWithNewIds(lib.map((t) => normalizeTask(t)))
  return canonicalize([...freshSource, ...slotted], slotIds)
}

export function mergePlanSourceFromLibrary(
  tasks: Task[],
  slotIds: string[],
): Task[] {
  return mergePlanSourceFromLibraryWithLib(tasks, slotIds, readLibrary())
}

export function summarizePlan(tasks: Task[]): PlanSnapshotSummary {
  const assigned = tasks.filter((t) => t.assignedTimeSlot != null)
  const completedAssigned = assigned.filter((t) => t.completed)
  return {
    taskCount: tasks.length,
    assignedCount: assigned.length,
    completedAssignedCount: completedAssigned.length,
    completedStars: completedAssigned.reduce((s, t) => s + t.stars, 0),
    assignedStars: assigned.reduce((s, t) => s + t.stars, 0),
  }
}

export function readHistory(): HistoryEntry[] {
  return safeParse<HistoryEntry[]>(localStorage.getItem(HISTORY_KEY)) ?? []
}

export function appendHistory(entry: HistoryEntry): void {
  const list = readHistory()
  list.unshift(entry)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 500)))
}

export function downloadPlanArchive(
  date: string,
  savedAt: string,
  tasks: Task[],
): void {
  const path = `plans/${date}/mission-plan.json`
  const payload = {
    path,
    date,
    savedAt,
    tasks,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `plans_${date.replaceAll('-', '_')}_mission-plan.json`
  a.rel = 'noopener'
  a.click()
  URL.revokeObjectURL(url)
}
