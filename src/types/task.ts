export type TimelinePreset = 'four' | 'three' | 'two'

export type ChecklistItem = {
  id: string
  text: string
  done: boolean
}

export type Task = {
  id: string
  title: string
  subtitle: string
  stars: 1 | 2 | 3
  category: string
  /** Timeline column id for the active layout preset (e.g. Morning, Early, Day). */
  assignedTimeSlot: string | null
  completed?: boolean
  notes?: string
  checklist?: ChecklistItem[]
}

export type TasksFile = {
  tasks: Task[]
}

export type DroppableId = 'source' | string
