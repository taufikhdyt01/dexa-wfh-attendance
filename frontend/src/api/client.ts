import axios from 'axios'
import type { Attendance, AttendanceFilter, Employee, EmployeeInput, Paginated, Role } from './types'

export const TOKEN_KEY = 'wfh.token'

export const http = axios.create({ baseURL: '/api' })

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(undefined, (error) => {
  // Expired or revoked session: drop the token and go back to the login page.
  if (axios.isAxiosError(error) && error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(TOKEN_KEY)
    window.location.assign('/login')
  }
  return Promise.reject(error)
})

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: string | string[] } | undefined)?.message
    if (Array.isArray(message)) return message.join(', ')
    return message ?? error.message
  }
  return 'Something went wrong, please try again'
}

export const photoUrl = (file: string) => `/uploads/${file}`

const data = <T>(promise: Promise<{ data: T }>) => promise.then((res) => res.data)

export const api = {
  login: (email: string, password: string) =>
    data(http.post<{ accessToken: string; user: Employee }>('/auth/login', { email, password })),
  me: () => data(http.get<Employee>('/auth/me')),

  employees: (params: { page: number; limit: number; search?: string; role?: Role }) =>
    data(http.get<Paginated<Employee>>('/employees', { params })),
  createEmployee: (input: EmployeeInput) => data(http.post<Employee>('/employees', input)),
  updateEmployee: (id: number, input: Partial<EmployeeInput>) => data(http.patch<Employee>(`/employees/${id}`, input)),
  deleteEmployee: (id: number) => data(http.delete<{ id: number }>(`/employees/${id}`)),

  today: () => data(http.get<{ data: Attendance | null }>('/attendance/today')).then((res) => res.data),
  checkIn: (photo: File, notes?: string) =>
    data(http.postForm<Attendance>('/attendance/check-in', { photo, ...(notes && { notes }) })),
  checkOut: (photo: File) => data(http.postForm<Attendance>('/attendance/check-out', { photo })),
  myAttendance: (params: Omit<AttendanceFilter, 'employeeId'>) =>
    data(http.get<Paginated<Attendance>>('/attendance/me', { params })),
  allAttendance: (params: AttendanceFilter) => data(http.get<Paginated<Attendance>>('/attendance', { params })),
}
