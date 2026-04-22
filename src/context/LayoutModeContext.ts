import { createContext } from 'react'

export type LayoutPreference = 'desktop' | 'mobile' | 'auto'

export type LayoutModeContextValue = {
  preference: LayoutPreference
  setPreference: (p: LayoutPreference) => void
  /** Resolved layout for Mission shell (auto uses viewport ≤767px). */
  isMobileLayout: boolean
}

export const LayoutModeContext = createContext<LayoutModeContextValue | null>(
  null,
)
