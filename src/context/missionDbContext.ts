import { createContext } from 'react'
import type { MissionDb } from '../db/missionDb'

export type DbCtx = {
  db: MissionDb | null
  ready: boolean
  error: string | null
  persist: () => void
  persistImmediate: () => Promise<void>
}

export const MissionDbContext = createContext<DbCtx | null>(null)
