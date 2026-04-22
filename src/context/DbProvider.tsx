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
  isSqliteFileHeader,
  openMissionDatabase,
  openMissionDatabaseFromBuffer,
  schedulePersistMissionDb,
} from '../db/missionDb'
import { idbSetMissionSqlite } from '../db/idb'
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

  const exportDatabaseBackup = useCallback(async () => {
    if (!db) throw new Error('Database is not available.')
    await flushPersistMissionDbNow(db)
    const bytes = db.export()
    const blob = new Blob([bytes], { type: 'application/x-sqlite3' })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `mission-control-backup-${stamp}.sqlite`
    a.rel = 'noopener'
    a.click()
    URL.revokeObjectURL(url)
  }, [db])

  const importDatabaseBackup = useCallback(
    async (file: File) => {
      const buf = new Uint8Array(await file.arrayBuffer())
      if (!isSqliteFileHeader(buf)) {
        throw new Error('File does not look like a SQLite database.')
      }
      let probe: MissionDb | null = null
      try {
        probe = await openMissionDatabaseFromBuffer(buf)
      } catch (e) {
        throw e instanceof Error ? e : new Error(String(e))
      } finally {
        probe?.close()
      }
      if (db) {
        await flushPersistMissionDbNow(db)
        db.close()
      }
      await idbSetMissionSqlite(buf)
      window.location.reload()
    },
    [db],
  )

  const value = useMemo(
    () => ({
      db,
      ready,
      error,
      persist,
      persistImmediate,
      exportDatabaseBackup,
      importDatabaseBackup,
    }),
    [
      db,
      ready,
      error,
      persist,
      persistImmediate,
      exportDatabaseBackup,
      importDatabaseBackup,
    ],
  )

  return (
    <MissionDbContext.Provider value={value}>
      {children}
    </MissionDbContext.Provider>
  )
}
