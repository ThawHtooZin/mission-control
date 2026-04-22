import { useEffect } from 'react'
import { todayLocalDate } from '../lib/dates'
import { readDailyGoals } from '../lib/goalsStorage'

function currentHm(): string {
  const n = new Date()
  const h = String(n.getHours()).padStart(2, '0')
  const m = String(n.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

function firedKey(date: string, goalId: string, hm: string): string {
  return `goal-reminder-fired:${date}:${goalId}:${hm}`
}

/**
 * Polls today's daily goals and fires browser notifications at the configured minute.
 */
export function GoalsReminderHost() {
  useEffect(() => {
    const tick = () => {
      const date = todayLocalDate()
      const hm = currentHm()
      const { items } = readDailyGoals(date)
      for (const g of items) {
        if (!g.reminderEnabled || g.completed || !g.reminderTime) continue
        if (g.reminderTime !== hm) continue
        if (sessionStorage.getItem(firedKey(date, g.id, hm))) continue
        sessionStorage.setItem(firedKey(date, g.id, hm), '1')

        const title = 'Daily goal reminder'
        const body = g.title || 'Goal'
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(title, { body, tag: g.id })
        }
      }
    }

    tick()
    const id = window.setInterval(tick, 30_000)
    return () => window.clearInterval(id)
  }, [])

  return null
}
