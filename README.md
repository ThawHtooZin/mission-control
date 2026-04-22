# Mission Control

A browser-based daily operations app: plan a day on a draggable timeline, keep a reusable block library, track goals, and zoom out on an Atlas calendar. Data stays on the device (SQLite in the browser plus optional localStorage mirrors).

---

## 1. Installation

### Prerequisites

- **Node.js** 20+ (LTS recommended)
- **npm** 10+ (ships with Node)

### Steps

```bash
git clone <your-repo-url> mission-control
cd mission-control
npm install
```

### Run locally

```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

### Production build

```bash
npm run build
npm run preview   # optional: serve the contents of dist/
```

### Lint

```bash
npm run lint
```

### First launch and network

The app loads **sql.js** WebAssembly from the jsDelivr CDN on first database init. Deploying offline or behind a strict firewall requires hosting the WASM yourself and pointing `locateFile` in `src/db/missionDb.ts` at that URL.

---

## 2. About

**Mission Control** is a single-page React application for:

- **Mission** — Pick a calendar day, arrange **source blocks** (unassigned tasks) and **timeline** slots (morning / day / evening style columns depending on layout). Drag-and-drop uses `@hello-pangea/dnd`. Edits persist continuously to **SQLite** (via sql.js) and are mirrored to **localStorage** for compatibility and exports.
- **Library** — Template blocks used to seed new days and refresh the Mission source pool when you push changes.
- **History** — Logged snapshots when you explicitly save a plan; includes downloadable JSON archives.
- **Goals** — Daily / weekly / monthly goal buckets (stored separately from Mission tasks).
- **Atlas** — Calendar-style overview (day / week / month / year) with heat from saved plans and optional **orbit notes** stored in SQLite.

**Layout modes** — In the top nav, **Auto** follows viewport width (stacked “phone” layout under 768px), or force **Phone** / **Desk** for mobile vs desktop chrome.

**Privacy** — No server is required for core use; all state lives in the browser (IndexedDB for the SQLite file, localStorage for mirrors and goals).

---

## 3. Usage (Use case) documentation

### Plan today’s work (Mission)

1. Open **Mission** (home). Choose the **Day** date in the header.
2. **Source blocks** (left, or top in phone layout) list unassigned tasks, sorted by stars. Filter by category with the pills.
3. Drag blocks into **Daily timeline** columns to schedule them. Drag within a column or back to source to reorder or unschedule.
4. Expand a timeline card for notes, checklist, and completion.
5. Use **Sections** to switch between 2 / 3 / 4 timeline columns (presets); tasks are remapped to valid slots.
6. **Save plan** writes history metadata, downloads an archive, and keeps SQLite + mirror in sync.
7. **Resync source** replaces only unassigned blocks from the Library while keeping timeline assignments.

### Maintain templates (Library)

1. Open **Library**.
2. Edit titles, subtitles, categories, and star weight. Changes autosave to SQLite and localStorage.
3. **Push to Mission source** bumps a sync token so open Mission days can merge fresh templates into the source pool.
4. **Reset built-in blocks** restores the bundled default library (no network fetch).

### Review past saves (History)

1. Open **History** and pick an entry to inspect summary metadata.
2. Snapshots are created when you use **Save plan** on Mission.

### Goals

1. Open **Goals** and choose daily, weekly, or monthly views.
2. Edit buckets and optional browser notifications from the Goals hub.

### Strategic overview (Atlas)

1. Open **Atlas**.
2. Switch **Day / Week / Month / Year** and use arrows to move the focus period.
3. Heat reflects how many plan rows exist per day in SQLite.
4. **Note this …** opens orbit notes for the selected period (stored in SQLite).

---

## 4. Technical documentation

### Stack

| Layer | Choice |
|--------|--------|
| UI | React 19, TypeScript, Tailwind CSS 4 (Vite plugin) |
| Routing | React Router 7 |
| Drag-and-drop | `@hello-pangea/dnd` |
| Local database | **sql.js** (SQLite compiled to WASM) |
| DB persistence | `IndexedDB` stores the exported SQLite binary (`src/db/idb.ts`) |
| Legacy / mirror | `localStorage` keys under `mission-control:*` (`src/lib/planStorage.ts`) |

### Important paths

| Path | Role |
|------|------|
| `src/main.tsx` | Root: `StrictMode`, `DbProvider`, `LayoutModeProvider`, `App` |
| `src/App.tsx` | Route table |
| `src/context/DbProvider.tsx` | Opens SQLite, runs one-time LS migration |
| `src/context/TaskProvider.tsx` | Per-day Mission state, drag end, DB + mirror writes |
| `src/db/missionDb.ts` | sql.js init, schema, debounced export to IndexedDB |
| `src/db/missionRepos.ts` | Plans, library rows, orbit notes, `planActivityInRange` |
| `src/data/builtInSeedTasks.ts` | Bundled default library (no `fetch`) |
| `src/lib/planStorage.ts` | Plan / library / history localStorage API |
| `src/lib/sourcePool.ts` | Source list order (must match drag logic) |
| `src/hooks/useLayoutMode.ts` | Desktop / mobile / auto layout |

### Data model (SQLite)

- **`tasks`** — `plan_date`, `slot_id` (null = source), `sort_order`, `is_library`, plus task fields JSON-friendly columns (`checklist_json`, etc.).
- **`plan_meta`** — `timeline_preset`, `library_sync_token` per day.
- **`orbit_notes`** — Scoped notes (`day` / `week` / `month` / `year` + period key).
- **`app_meta`** — e.g. `ls_migrated_v1` after importing legacy localStorage plans.

Full plan rows for a day are rewritten on change so **sort order stays stable** across drags.

### Drag-and-drop and source order

The Source panel renders tasks with **star sort** and optional **category filter**. `onDragEnd` builds lists with `buildMissionSourcePool` and **`draggableId`** so the moved task matches the UI, not raw partition order alone.

### Scripts

| Script | Command |
|--------|---------|
| Dev server | `npm run dev` |
| Production bundle | `npm run build` → `dist/` |
| Preview build | `npm run preview` |
| ESLint | `npm run lint` |

### Environment

- **Vite** 8 with `@vitejs/plugin-react` and `@tailwindcss/vite`.
- Type-checking is enforced via `tsc` during `vite build` when configured; primary gate is `npm run build` + `npm run lint`.

---

## License

Private project (`"private": true` in `package.json`). Add a `LICENSE` file if you open-source the repo.
