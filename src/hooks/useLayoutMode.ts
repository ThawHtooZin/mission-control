import { useContext } from 'react'
import { LayoutModeContext } from '../context/LayoutModeContext'

export function useLayoutMode() {
  const ctx = useContext(LayoutModeContext)
  if (!ctx) {
    throw new Error('useLayoutMode must be used within LayoutModeProvider')
  }
  return ctx
}
