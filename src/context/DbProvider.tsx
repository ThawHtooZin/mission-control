import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { MissionDb } from '../db/missionDb'
import {
  flushPersistMissionDbNow,
  openMissionDatabase,
  schedulePersistMissionDb,
} from '../db/missionDb'
import { migrateLocalStoragePlansIntoDb } from '../db/missionRepos'
import { MissionDbContext } from './missionDbContext'

export function DbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<MissionDb | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const instance = await openMissionDatabase()
        if (cancelled) {
          instance.close()
          return
        }
        migrateLocalStoragePlansIntoDb(instance)
        setDb(instance)
        setReady(true)
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Database init failed')
          setReady(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback(() => {
    if (db) schedulePersistMissionDb(db)
  }, [db])

  const persistImmediate = useCallback(async () => {
    if (db) await flushPersistMissionDbNow(db)
  }, [db])

  const value = useMemo(
    () => ({ db, ready, error, persist, persistImmediate }),
    [db, ready, error, persist, persistImmediate],
  )

  return (
    <MissionDbContext.Provider value={value}>
      {children}
    </MissionDbContext.Provider>
  )
}
