export type Role = 'ADMIN' | 'EMPLOYEE'

export interface Employee {
  id: number
  employeeCode: string
  fullName: string
  email: string
  role: Role
  position: string
  department: string
  phone: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type EmployeeSummary = Pick<Employee, 'id' | 'employeeCode' | 'fullName' | 'department' | 'position'>

export interface AttendanceBreak {
  id: number
  startedAt: string
  endedAt: string | null
}

export interface Attendance {
  id: number
  employeeId: number
  attendanceDate: string
  clockInAt: string
  clockInPhoto: string
  clockOutAt: string | null
  clockOutPhoto: string | null
  notes: string | null
  isLate: boolean
  breaks: AttendanceBreak[]
  breakMinutes: number
  workMinutes: number | null
  employee?: EmployeeSummary | null
}

export interface Paginated<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

export interface EmployeeInput {
  employeeCode: string
  fullName: string
  email: string
  password?: string
  role: Role
  position: string
  department: string
  phone?: string | null
  isActive: boolean
}

export interface DateRange {
  dateFrom?: string
  dateTo?: string
}

export interface AttendanceFilter extends DateRange {
  page: number
  limit: number
  employeeId?: number
}

export interface WorkSchedule {
  workStartTime: string
  lateToleranceMinutes: number
  /** 0 = Sunday ... 6 = Saturday */
  workDays: number[]
  updatedAt: string
}

export interface Holiday {
  id: number
  date: string
  name: string
}

export interface AdminDashboard {
  date: string
  isWorkday: boolean
  holiday: string | null
  totalEmployees: number
  clockedIn: number
  onBreak: number
  clockedOut: number
  late: number
  notClockedIn: EmployeeSummary[]
  today: Attendance[]
  trend: { date: string; isWorkday: boolean; present: number; late: number }[]
}
