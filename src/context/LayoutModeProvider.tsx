import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  LayoutModeContext,
  type LayoutPreference,
} from './LayoutModeContext'

const STORAGE_KEY = 'mission-control:layout-preference'

function readStored(): LayoutPreference | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'desktop' || v === 'mobile' || v === 'auto') return v
  } catch {
    /* ignore */
  }
  return null
}

export function LayoutModeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LayoutPreference>(
    () => readStored() ?? 'auto',
  )
  const [narrowViewport, setNarrowViewport] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(max-width: 767px)').matches
  })

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = () => setNarrowViewport(mq.matches)
    mq.addEventListener('change', onChange)
    onChange()
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const setPreference = useCallback((p: LayoutPreference) => {
    setPreferenceState(p)
    try {
      localStorage.setItem(STORAGE_KEY, p)
    } catch {
      /* ignore */
    }
  }, [])

  const isMobileLayout =
    preference === 'mobile' ||
    (preference === 'auto' && narrowViewport)

  const value = useMemo(
    () => ({ preference, setPreference, isMobileLayout }),
    [preference, setPreference, isMobileLayout],
  )

  return (
    <LayoutModeContext.Provider value={value}>
      {children}
    </LayoutModeContext.Provider>
  )
}
