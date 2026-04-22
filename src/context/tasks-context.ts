import { createContext } from 'react'
import type { DropResult } from '@hello-pangea/dnd'
import type { SlotDefinition } from '../lib/slotPresets'
import type { Task, TimelinePreset } from '../types/task'

export type TaskContextValue = {
  planDate: string
  timelinePreset: TimelinePreset
  setTimelinePreset: (preset: TimelinePreset) => void
  timelineSlots: SlotDefinition[]
  tasks: Task[]
  loading: boolean
  error: string | null
  assignedStarTotal: number
  completedStarTotal: number
  dailyGoalPercent: number
  categories: string[]
  /** Category filter for Source blocks (must match drag list order). */
  sourceCategoryFilter: string
  setSourceCategoryFilter: (category: string) => void
  onDragEnd: (result: DropResult) => void
  updateTask: (id: string, patch: Partial<Task>) => void
  addTask: (input: Omit<Task, 'id' | 'assignedTimeSlot'> & { id?: string }) => void
  removeTask: (id: string) => void
  setNotes: (id: string, notes: string) => void
  toggleCompleted: (id: string) => void
  addChecklistItem: (id: string, text: string) => void
  toggleChecklistItem: (taskId: string, itemId: string) => void
  updateChecklistText: (taskId: string, itemId: string, text: string) => void
  removeChecklistItem: (taskId: string, itemId: string) => void
  duplicateTaskToTimeline: (id: string, slot: string) => void
  savePlanSnapshot: () => string
}

export const TaskContext = createContext<TaskContextValue | null>(null)
