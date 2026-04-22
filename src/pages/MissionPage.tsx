import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TaskProvider } from '../context/TaskProvider'
import { Dashboard } from '../components/Dashboard'
import { todayLocalDate } from '../lib/dates'

function isIsoDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s)
}

export function MissionPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('d') ?? ''
  const planDate = isIsoDate(raw) ? raw : todayLocalDate()

  useEffect(() => {
    if (raw && !isIsoDate(raw)) {
      setSearchParams({}, { replace: true })
    }
  }, [raw, setSearchParams])

  const setPlanDate = (next: string) => {
    const t = todayLocalDate()
    if (next === t) {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ d: next }, { replace: true })
    }
  }

  return (
    <TaskProvider key={planDate} planDate={planDate}>
      <Dashboard onPlanDateChange={setPlanDate} />
    </TaskProvider>
  )
}
