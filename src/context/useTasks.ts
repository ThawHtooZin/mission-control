import { useContext } from 'react'
import { TaskContext } from './tasks-context'

export function useTasks() {
  const ctx = useContext(TaskContext)
  if (!ctx) throw new Error('useTasks must be used within TaskProvider')
  return ctx
}
