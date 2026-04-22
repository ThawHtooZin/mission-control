import { createContext } from 'react'
import type { MissionDb } from '../db/missionDb'

export type DbCtx = {
  db: MissionDb | null
  ready: boolean
  error: string | null
  persist: () => void
  persistImmediate: () => Promise<void>
  /** Flush and download the full SQLite file (library, plans, orbit notes, meta). */
  exportDatabaseBackup: () => Promise<void>
  /** Replace IndexedDB DB from a `.sqlite` backup, then reload the app. */
  importDatabaseBackup: (file: File) => Promise<void>
}

export const MissionDbContext = createContext<DbCtx | null>(null)
