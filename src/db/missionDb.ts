import initSqlJs from 'sql.js'
import type { Database } from 'sql.js'
import { idbGetMissionSqlite, idbSetMissionSqlite } from './idb'

const SQL_JS_VERSION = '1.14.1'

const locateFile = (file: string) =>
  `https://cdn.jsdelivr.net/npm/sql.js@${SQL_JS_VERSION}/dist/${file}`

let sqlModulePromise: Promise<ReturnType<typeof initSqlJs>> | null = null

function getSqlJs() {
  if (!sqlModulePromise) {
    sqlModulePromise = initSqlJs({ locateFile })
  }
  return sqlModulePromise
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS app_meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  stars INTEGER NOT NULL,
  category TEXT NOT NULL,
  plan_date TEXT,
  slot_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  checklist_json TEXT NOT NULL DEFAULT '[]',
  is_library INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_tasks_plan ON tasks(plan_date, is_library);

CREATE TABLE IF NOT EXISTS plan_meta (
  plan_date TEXT PRIMARY KEY,
  timeline_preset TEXT NOT NULL DEFAULT 'four',
  library_sync_token TEXT
);

CREATE TABLE IF NOT EXISTS orbit_notes (
  scope TEXT NOT NULL CHECK (scope IN ('day','week','month','year')),
  period_key TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  accent TEXT NOT NULL DEFAULT 'sky',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (scope, period_key)
);
`

export type MissionDb = Database

let persistTimer: ReturnType<typeof setTimeout> | null = null

export function schedulePersistMissionDb(db: MissionDb): void {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    persistTimer = null
    void idbSetMissionSqlite(db.export())
  }, 120)
}

export async function openMissionDatabase(): Promise<MissionDb> {
  const SQL = await getSqlJs()
  const existing = await idbGetMissionSqlite()
  const db = existing?.byteLength
    ? new SQL.Database(existing)
    : new SQL.Database()
  db.exec(SCHEMA)
  return db
}

export function flushPersistMissionDbNow(db: MissionDb): Promise<void> {
  if (persistTimer) {
    clearTimeout(persistTimer)
    persistTimer = null
  }
  return idbSetMissionSqlite(db.export())
}
