import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CalendarDays,
  History,
  LayoutGrid,
  Monitor,
  Orbit,
  Radar,
  Smartphone,
  Sparkles,
  Target,
} from 'lucide-react'
import { GoalsReminderHost } from './GoalsReminderHost'
import { useLayoutMode } from '../hooks/useLayoutMode'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
    isActive
      ? 'bg-sky-500/15 text-sky-200 ring-1 ring-sky-500/30'
      : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
  }`

const modeBtn =
  'rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wide transition'

function LayoutModeToggle() {
  const { preference, setPreference } = useLayoutMode()

  return (
    <div
      className="ml-auto flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-800/90 bg-slate-950/60 p-0.5"
      title="Layout: Auto follows screen width; Phone stacks Mission; Desktop uses side-by-side"
    >
      <button
        type="button"
        onClick={() => setPreference('auto')}
        className={`${modeBtn} ${
          preference === 'auto'
            ? 'bg-violet-500/20 text-violet-100 ring-1 ring-violet-500/35'
            : 'text-slate-500 hover:text-slate-300'
        }`}
      >
        <Sparkles className="mx-auto mb-0.5 h-3 w-3" />
        Auto
      </button>
      <button
        type="button"
        onClick={() => setPreference('mobile')}
        className={`${modeBtn} ${
          preference === 'mobile'
            ? 'bg-sky-500/20 text-sky-100 ring-1 ring-sky-500/35'
            : 'text-slate-500 hover:text-slate-300'
        }`}
      >
        <Smartphone className="mx-auto mb-0.5 h-3 w-3" />
        Phone
      </button>
      <button
        type="button"
        onClick={() => setPreference('desktop')}
        className={`${modeBtn} ${
          preference === 'desktop'
            ? 'bg-emerald-500/15 text-emerald-100 ring-1 ring-emerald-500/30'
            : 'text-slate-500 hover:text-slate-300'
        }`}
      >
        <Monitor className="mx-auto mb-0.5 h-3 w-3" />
        Desk
      </button>
    </div>
  )
}

export function AppShell() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-full flex-col bg-slate-950 text-slate-100">
      <GoalsReminderHost />
      <nav className="flex shrink-0 flex-wrap items-center gap-1 border-b border-slate-800/80 bg-slate-900/50 px-3 py-2">
        <span className="mr-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-300">
          <Orbit className="h-4 w-4 text-sky-400" />
          Ops
        </span>
        <NavLink to="/" end className={linkClass}>
          <CalendarDays className="h-3.5 w-3.5" />
          Mission
        </NavLink>
        <NavLink to="/atlas" className={linkClass}>
          <Radar className="h-3.5 w-3.5" />
          Atlas
        </NavLink>
        <NavLink to="/library" className={linkClass}>
          <LayoutGrid className="h-3.5 w-3.5" />
          Library
        </NavLink>
        <NavLink to="/history" className={linkClass}>
          <History className="h-3.5 w-3.5" />
          History
        </NavLink>
        <NavLink
          to="/goals"
          className={({ isActive }) =>
            linkClass({ isActive: isActive || pathname.startsWith('/goals') })
          }
        >
          <Target className="h-3.5 w-3.5" />
          Goals
        </NavLink>
        <LayoutModeToggle />
      </nav>
      <div className="min-h-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
