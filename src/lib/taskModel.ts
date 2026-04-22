import type { DroppableId, Task } from '../types/task'

export function clampStars(n: number): 1 | 2 | 3 {
  if (n >= 3) return 3
  if (n >= 2) return 2
  return 1
}

export function normalizeTask(raw: Task): Task {
  return {
    ...raw,
    stars: clampStars(raw.stars),
    assignedTimeSlot: raw.assignedTimeSlot ?? null,
    completed: Boolean(raw.completed),
    notes: raw.notes ?? '',
    checklist: Array.isArray(raw.checklist) ? raw.checklist : [],
  }
}

export function canonicalize(tasks: Task[], slotIds: string[]): Task[] {
  const source = tasks.filter((t) => t.assignedTimeSlot == null)
  const slotted = slotIds.flatMap((slot) =>
    tasks.filter((t) => t.assignedTimeSlot === slot),
  )
  return [...source, ...slotted]
}

export function partition(tasks: Task[], slotIds: string[]): Map<DroppableId, Task[]> {
  const map = new Map<DroppableId, Task[]>()
  map.set(
    'source',
    tasks.filter((t) => t.assignedTimeSlot == null),
  )
  for (const slot of slotIds) {
    map.set(slot, tasks.filter((t) => t.assignedTimeSlot === slot))
  }
  return map
}

export function mergePartition(
  parts: Map<DroppableId, Task[]>,
  slotIds: string[],
): Task[] {
  const source = parts.get('source') ?? []
  const rest = slotIds.flatMap((s) => parts.get(s) ?? [])
  return [...source, ...rest]
}

export function normalizeLibraryTask(raw: Task): Task {
  return normalizeTask({ ...raw, assignedTimeSlot: null })
}
