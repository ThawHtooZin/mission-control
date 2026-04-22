import { useContext } from 'react'
import { MissionDbContext } from '../context/missionDbContext'

export function useMissionDb() {
  const ctx = useContext(MissionDbContext)
  if (!ctx) {
    throw new Error('useMissionDb must be used within DbProvider')
  }
  return ctx
}
