import type { MissionDb } from './missionDb'
import type { Task, TimelinePreset } from '../types/task'
import { canonicalize, normalizeTask } from '../lib/taskModel'
import { getSlotIds } from '../lib/slotPresets'
import { getBuiltInSeedTasks } from '../data/builtInSeedTasks'
import {
  LIBRARY_KEY,
  readLibrary,
  readPlan,
  writeLibrary,
  type PlanFile,
} from '../lib/planStorage'

const META_LS_MIGRATED = 'ls_migrated_v1'

function getMeta(db: MissionDb, k: string): string | undefined {
  const stmt = db.prepare('SELECT v FROM app_meta WHERE k = ?')
  stmt.bind([k])
  if (!stmt.step()) {
    stmt.free()
    return undefined
  }
  const v = stmt.get()[0]
  stmt.free()
  return v != null ? String(v) : undefined
}

function setMeta(db: MissionDb, k: string, v: string): void {
  db.run('INSERT OR REPLACE INTO app_meta (k, v) VALUES (?, ?)', [k, v])
}

function rowToTask(row: Record<string, unknown>): Task {
  const checklistRaw = row.checklist_json
  let checklist: Task['checklist'] = []
  if (typeof checklistRaw === 'string') {
    try {
      const parsed = JSON.parse(checklistRaw) as unknown
      checklist = Array.isArray(parsed) ? (parsed as Task['checklist']) : []
    } catch {
      checklist = []
    }
  }
  return normalizeTask({
    id: String(row.id),
    title: String(row.title ?? ''),
    subtitle: String(row.subtitle ?? ''),
    stars: Math.min(3, Math.max(1, Number(row.stars) || 1)) as Task['stars'],
    category: String(row.category ?? 'General'),
    assignedTimeSlot:
      row.slot_id == null || row.slot_id === ''
        ? null
        : String(row.slot_id),
    completed: Boolean(row.completed),
    notes: String(row.notes ?? ''),
    checklist,
  })
}

function selectTasksByQuery(
  db: MissionDb,
  sql: string,
  params: (string | number | null)[],
): Record<string, unknown>[] {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const out: Record<string, unknown>[] = []
  while (stmt.step()) {
    out.push(stmt.getAsObject())
  }
  stmt.free()
  return out
}

export function migrateLocalStoragePlansIntoDb(db: MissionDb): void {
  if (getMeta(db, META_LS_MIGRATED) === '1') return

  try {
    const planPrefix = 'mission-control:plan:'
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(planPrefix)) continue
      const date = key.slice(planPrefix.length)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
      const plan = readPlan(date)
      if (plan?.tasks?.length) {
        replacePlanInDb(db, date, plan.tasks, plan.timelinePreset ?? 'four', {
          librarySyncToken: plan.librarySyncToken,
        })
      }
    }

    const lib = readLibrary()
    if (lib?.length) {
      replaceLibraryInDb(db, lib.map((t) => normalizeTask(t)))
    }
  } finally {
    setMeta(db, META_LS_MIGRATED, '1')
  }
}

export type LoadedPlan = {
  tasks: Task[]
  timelinePreset: TimelinePreset
  librarySyncToken?: string
}

export function countPlanRows(db: MissionDb, planDate: string): number {
  const stmt = db.prepare(
    'SELECT COUNT(1) AS c FROM tasks WHERE plan_date = ? AND is_library = 0',
  )
  stmt.bind([planDate])
  if (!stmt.step()) {
    stmt.free()
    return 0
  }
  const v = stmt.get()[0]
  stmt.free()
  return typeof v === 'number' ? v : Number(v) || 0
}

export function loadPlanFromDb(db: MissionDb, planDate: string): LoadedPlan | null {
  const metaRows = selectTasksByQuery(
    db,
    'SELECT timeline_preset, library_sync_token FROM plan_meta WHERE plan_date = ?',
    [planDate],
  )
  const meta = metaRows[0]
  const timelinePreset = (meta?.timeline_preset as TimelinePreset) ?? 'four'
  const librarySyncToken =
    meta?.library_sync_token != null
      ? String(meta.library_sync_token)
      : undefined

  const rows = selectTasksByQuery(
    db,
    `SELECT id, title, subtitle, stars, category, slot_id, sort_order, completed, notes, checklist_json
     FROM tasks WHERE plan_date = ? AND is_library = 0`,
    [planDate],
  )
  if (!rows.length && !metaRows.length) return null

  const slotIds = getSlotIds(timelinePreset)
  const bySlot = new Map<string | null, Task[]>()
  bySlot.set(null, [])
  for (const s of slotIds) bySlot.set(s, [])

  for (const raw of rows) {
    const t = rowToTask(raw)
    const slot = t.assignedTimeSlot
    const bucket = bySlot.get(slot) ?? []
    bucket.push(t)
    bySlot.set(slot, bucket)
  }

  const sortBucket = (list: Task[]) =>
    [...list].sort((a, b) => {
      const ra = rows.find((r) => r.id === a.id)
      const rb = rows.find((r) => r.id === b.id)
      const oa = Number(ra?.sort_order ?? 0)
      const ob = Number(rb?.sort_order ?? 0)
      return oa - ob
    })

  const source = sortBucket([...(bySlot.get(null) ?? [])])
  const slotted = slotIds.flatMap((sid) => sortBucket([...(bySlot.get(sid) ?? [])]))
  const tasks = canonicalize([...source, ...slotted], slotIds)

  return { tasks, timelinePreset, librarySyncToken }
}

export function replacePlanInDb(
  db: MissionDb,
  planDate: string,
  tasks: Task[],
  timelinePreset: TimelinePreset,
  opts?: { librarySyncToken?: string | null },
): void {
  const slotIds = getSlotIds(timelinePreset)
  const ordered = canonicalize(
    tasks.map((t) => normalizeTask(t)),
    slotIds,
  )
  const parts = new Map<string | null, Task[]>()
  parts.set(null, ordered.filter((t) => t.assignedTimeSlot == null))
  for (const sid of slotIds) {
    parts.set(sid, ordered.filter((t) => t.assignedTimeSlot === sid))
  }

  db.run('BEGIN')
  try {
    db.run('DELETE FROM tasks WHERE plan_date = ? AND is_library = 0', [
      planDate,
    ])
    const insert = db.prepare(
      `INSERT INTO tasks (
        id, title, subtitle, stars, category, plan_date, slot_id, sort_order,
        completed, notes, checklist_json, is_library
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,0)`,
    )
    const flushBucket = (slot: string | null, list: Task[]) => {
      list.forEach((t, idx) => {
        insert.run([
          t.id,
          t.title,
          t.subtitle,
          t.stars,
          t.category,
          planDate,
          slot,
          idx,
          t.completed ? 1 : 0,
          t.notes ?? '',
          JSON.stringify(t.checklist ?? []),
        ])
      })
    }
    flushBucket(null, parts.get(null) ?? [])
    for (const sid of slotIds) {
      flushBucket(sid, parts.get(sid) ?? [])
    }
    insert.free()

    const prev = selectTasksByQuery(
      db,
      'SELECT library_sync_token FROM plan_meta WHERE plan_date = ?',
      [planDate],
    )[0]
    const token =
      opts && 'librarySyncToken' in opts
        ? opts.librarySyncToken ?? null
        : prev?.library_sync_token != null
          ? String(prev.library_sync_token)
          : null

    db.run(
      `INSERT OR REPLACE INTO plan_meta (plan_date, timeline_preset, library_sync_token)
       VALUES (?, ?, ?)`,
      [planDate, timelinePreset, token],
    )
    db.run('COMMIT')
  } catch (e) {
    db.run('ROLLBACK')
    throw e
  }
}

export function loadLibraryTasksFromDb(db: MissionDb): Task[] {
  const rows = selectTasksByQuery(
    db,
    `SELECT id, title, subtitle, stars, category, slot_id, sort_order, completed, notes, checklist_json
     FROM tasks WHERE is_library = 1 ORDER BY sort_order ASC, id ASC`,
    [],
  )
  return rows.map((r) =>
    normalizeTask({
      ...rowToTask(r),
      assignedTimeSlot: null,
    }),
  )
}

export function replaceLibraryInDb(db: MissionDb, tasks: Task[]): void {
  db.run('BEGIN')
  try {
    db.run('DELETE FROM tasks WHERE is_library = 1')
    const insert = db.prepare(
      `INSERT INTO tasks (
        id, title, subtitle, stars, category, plan_date, slot_id, sort_order,
        completed, notes, checklist_json, is_library
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`,
    )
    tasks.forEach((t, idx) => {
      const n = normalizeTask({ ...t, assignedTimeSlot: null })
      insert.run([
        n.id,
        n.title,
        n.subtitle,
        n.stars,
        n.category,
        null,
        null,
        idx,
        n.completed ? 1 : 0,
        n.notes ?? '',
        JSON.stringify(n.checklist ?? []),
      ])
    })
    insert.free()
    db.run('COMMIT')
  } catch (e) {
    db.run('ROLLBACK')
    throw e
  }
}

export type OrbitScope = 'day' | 'week' | 'month' | 'year'

export type OrbitNote = {
  scope: OrbitScope
  periodKey: string
  title: string
  body: string
  accent: string
  updatedAt: string
}

export function loadOrbitNote(
  db: MissionDb,
  scope: OrbitScope,
  periodKey: string,
): OrbitNote | null {
  const rows = selectTasksByQuery(
    db,
    'SELECT scope, period_key, title, body, accent, updated_at FROM orbit_notes WHERE scope = ? AND period_key = ?',
    [scope, periodKey],
  )
  const r = rows[0]
  if (!r) return null
  return {
    scope: r.scope as OrbitScope,
    periodKey: String(r.period_key),
    title: String(r.title ?? ''),
    body: String(r.body ?? ''),
    accent: String(r.accent ?? 'sky'),
    updatedAt: String(r.updated_at ?? ''),
  }
}

export function upsertOrbitNote(db: MissionDb, note: OrbitNote): void {
  const now = new Date().toISOString()
  db.run(
    `INSERT OR REPLACE INTO orbit_notes (scope, period_key, title, body, accent, updated_at)
     VALUES (?,?,?,?,?,?)`,
    [note.scope, note.periodKey, note.title, note.body, note.accent, now],
  )
}

export function planActivityInRange(
  db: MissionDb,
  fromDate: string,
  toDate: string,
): Map<string, { count: number; stars: number }> {
  const rows = selectTasksByQuery(
    db,
    `SELECT plan_date,
            COUNT(1) AS c,
            COALESCE(SUM(stars), 0) AS st
     FROM tasks
     WHERE is_library = 0 AND plan_date IS NOT NULL
       AND plan_date >= ? AND plan_date <= ?
     GROUP BY plan_date`,
    [fromDate, toDate],
  )
  const m = new Map<string, { count: number; stars: number }>()
  for (const r of rows) {
    const d = String(r.plan_date)
    m.set(d, {
      count: Number(r.c) || 0,
      stars: Number(r.st) || 0,
    })
  }
  return m
}

/** Import a single plan from parsed JSON if caller has raw PlanFile. */
export function importPlanFileIfPresent(db: MissionDb, date: string, file: PlanFile): void {
  replacePlanInDb(db, date, file.tasks, file.timelinePreset ?? 'four', {
    librarySyncToken: file.librarySyncToken,
  })
}

/** Read library from localStorage JSON shape without using readLibrary() — for migration edge cases. */
/** Library rows for Mission seeding: prefer SQLite, else localStorage / seed file. */
export function ensureLibraryHydrated(db: MissionDb | null): Task[] {
  if (db) {
    const rows = loadLibraryTasksFromDb(db)
    if (rows.length > 0) return rows
  }
  const fromDisk = readLibrary()
  if (fromDisk && fromDisk.length > 0) {
    const normalized = fromDisk.map((t) => normalizeTask(t))
    if (db) replaceLibraryInDb(db, normalized)
    return normalized
  }
  const seed = getBuiltInSeedTasks()
  writeLibrary(seed, { bumpMissionSync: false })
  if (db) replaceLibraryInDb(db, seed.map((t) => normalizeTask(t)))
  return seed
}

export function readLibraryFromLsRaw(): Task[] | undefined {
  const raw = localStorage.getItem(LIBRARY_KEY)
  if (!raw) return undefined
  try {
    const data = JSON.parse(raw) as { tasks?: Task[] }
    if (!Array.isArray(data.tasks)) return undefined
    return data.tasks
  } catch {
    return undefined
  }
}
