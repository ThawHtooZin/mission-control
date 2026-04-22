import type { GoalItem, GoalsBucket } from '../types/goals'

const PREFIX = 'mission-control:goals:'

function keyDaily(date: string): string {
  return `${PREFIX}daily:${date}`
}

function keyWeekly(weekMonday: string): string {
  return `${PREFIX}weekly:${weekMonday}`
}

function keyMonthly(monthKey: string): string {
  return `${PREFIX}monthly:${monthKey}`
}

function safeParse<T>(raw: string | null): T | undefined {
  if (!raw) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

export function readDailyGoals(date: string): GoalsBucket {
  const data = safeParse<GoalsBucket>(localStorage.getItem(keyDaily(date)))
  return { items: data?.items ?? [], updatedAt: data?.updatedAt }
}

export function writeDailyGoals(date: string, items: GoalItem[]): void {
  const payload: GoalsBucket = {
    items,
    updatedAt: new Date().toISOString(),
  }
  localStorage.setItem(keyDaily(date), JSON.stringify(payload))
}

export function readWeeklyGoals(weekMonday: string): GoalsBucket {
  const data = safeParse<GoalsBucket>(localStorage.getItem(keyWeekly(weekMonday)))
  return { items: data?.items ?? [], updatedAt: data?.updatedAt }
}

export function writeWeeklyGoals(weekMonday: string, items: GoalItem[]): void {
  const payload: GoalsBucket = {
    items,
    updatedAt: new Date().toISOString(),
  }
  localStorage.setItem(keyWeekly(weekMonday), JSON.stringify(payload))
}

export function readMonthlyGoals(monthKey: string): GoalsBucket {
  const data = safeParse<GoalsBucket>(localStorage.getItem(keyMonthly(monthKey)))
  return { items: data?.items ?? [], updatedAt: data?.updatedAt }
}

export function writeMonthlyGoals(monthKey: string, items: GoalItem[]): void {
  const payload: GoalsBucket = {
    items,
    updatedAt: new Date().toISOString(),
  }
  localStorage.setItem(keyMonthly(monthKey), JSON.stringify(payload))
}

export function newGoalItem(title: string): GoalItem {
  return {
    id: `g-${crypto.randomUUID()}`,
    title,
    notes: '',
    reminderEnabled: false,
    reminderTime: null,
    completed: false,
    createdAt: new Date().toISOString(),
  }
}
