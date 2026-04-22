import type { Task } from '../types/task'

/** Matches `SourcePanel`: unassigned tasks, optional category filter, stars high-first. */
export function buildMissionSourcePool(
  tasks: Task[],
  category: string,
): Task[] {
  const unassigned = tasks.filter((t) => t.assignedTimeSlot == null)
  const filtered =
    category === 'All'
      ? unassigned
      : unassigned.filter((t) => t.category === category)
  return [...filtered].sort((a, b) => b.stars - a.stars)
}
