import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { MissionPage } from './pages/MissionPage'
import { LibraryPage } from './pages/LibraryPage'
import { HistoryPage } from './pages/HistoryPage'
import { HistoryDetailPage } from './pages/HistoryDetailPage'
import { GoalsHubPage } from './pages/goals/GoalsHubPage'
import { DailyGoalsPage } from './pages/goals/DailyGoalsPage'
import { WeeklyGoalsPage } from './pages/goals/WeeklyGoalsPage'
import { MonthlyGoalsPage } from './pages/goals/MonthlyGoalsPage'
import { AtlasPage } from './pages/atlas/AtlasPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<MissionPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:date" element={<HistoryDetailPage />} />
          <Route path="/goals" element={<GoalsHubPage />} />
          <Route path="/goals/daily" element={<DailyGoalsPage />} />
          <Route path="/goals/weekly" element={<WeeklyGoalsPage />} />
          <Route path="/goals/monthly" element={<MonthlyGoalsPage />} />
          <Route path="/atlas" element={<AtlasPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
