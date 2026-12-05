import { lazy, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'
import { LoginPage } from './pages/LoginPage'

// Pages load on demand so the first paint only ships the shell.
const page = <K extends string>(load: () => Promise<Record<K, () => ReactNode>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const DashboardPage = page(() => import('./pages/DashboardPage'), 'DashboardPage')
const MyAttendancePage = page(() => import('./pages/MyAttendancePage'), 'MyAttendancePage')
const ProfilePage = page(() => import('./pages/ProfilePage'), 'ProfilePage')
const EmployeesPage = page(() => import('./pages/EmployeesPage'), 'EmployeesPage')
const AttendanceReportPage = page(() => import('./pages/AttendanceReportPage'), 'AttendanceReportPage')
const MyRequestsPage = page(() => import('./pages/MyRequestsPage'), 'MyRequestsPage')
const ApprovalsPage = page(() => import('./pages/ApprovalsPage'), 'ApprovalsPage')
const WorkSchedulePage = page(() => import('./pages/WorkSchedulePage'), 'WorkSchedulePage')

const adminOnly = (element: ReactNode) => <ProtectedRoute roles={['ADMIN']}>{element}</ProtectedRoute>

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
        <Route index element={<DashboardPage />} />
        <Route path="attendance" element={<MyAttendancePage />} />
        <Route path="requests" element={<MyRequestsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="admin/employees" element={adminOnly(<EmployeesPage />)} />
        <Route path="admin/attendance" element={adminOnly(<AttendanceReportPage />)} />
        <Route path="admin/approvals" element={adminOnly(<ApprovalsPage />)} />
        <Route path="admin/work-schedule" element={adminOnly(<WorkSchedulePage />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
