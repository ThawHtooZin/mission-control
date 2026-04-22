export type GoalItem = {
  id: string
  title: string
  notes: string
  /** Local HH:mm (24h input friendly); only used when reminderEnabled */
  reminderTime: string | null
  reminderEnabled: boolean
  completed: boolean
  createdAt: string
}

export type GoalsBucket = {
  items: GoalItem[]
  updatedAt?: string
}
