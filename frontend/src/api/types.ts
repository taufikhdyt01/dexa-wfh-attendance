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

export interface Attendance {
  id: number
  employeeId: number
  attendanceDate: string
  checkInAt: string
  checkInPhoto: string
  checkOutAt: string | null
  checkOutPhoto: string | null
  notes: string | null
  employee?: Pick<Employee, 'id' | 'employeeCode' | 'fullName' | 'department' | 'position'> | null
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

export interface AttendanceFilter {
  page: number
  limit: number
  employeeId?: number
  dateFrom?: string
  dateTo?: string
}
