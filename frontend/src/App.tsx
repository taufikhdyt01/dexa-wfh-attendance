import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'
import { EmployeesPage } from './pages/EmployeesPage'
import { HistoryPage } from './pages/HistoryPage'
import { LoginPage } from './pages/LoginPage'
import { MonitoringPage } from './pages/MonitoringPage'
import { TodayPage } from './pages/TodayPage'

function Home() {
  const { user } = useAuth()
  return <Navigate to={user?.role === 'ADMIN' ? '/admin/attendance' : '/attendance'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Home />} />
        <Route path="attendance" element={<TodayPage />} />
        <Route path="attendance/history" element={<HistoryPage />} />
        <Route
          path="admin/employees"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <EmployeesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/attendance"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <MonitoringPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
