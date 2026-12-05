import { Role } from './constants';

/** Dates arrive as ISO strings once they cross the TCP transport. */
type Timestamp = Date | string;

export interface EmployeeView {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  role: Role;
  position: string;
  department: string;
  phone: string | null;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type EmployeeSummary = Pick<EmployeeView, 'id' | 'employeeCode' | 'fullName' | 'department' | 'position'>;

export interface BreakView {
  id: number;
  startedAt: Timestamp;
  endedAt: Timestamp | null;
}

export interface AttendanceView {
  id: number;
  employeeId: number;
  attendanceDate: string;
  clockInAt: Timestamp;
  clockInPhoto: string;
  clockOutAt: Timestamp | null;
  clockOutPhoto: string | null;
  notes: string | null;
  isLate: boolean;
  breaks: BreakView[];
  /** Minutes spent on breaks (an open break counts until now). */
  breakMinutes: number;
  /** Clock-in to clock-out minus breaks; null until clocked out. */
  workMinutes: number | null;
  employee?: EmployeeSummary | null;
}

export interface WorkScheduleView {
  /** HH:mm in APP_TIMEZONE */
  workStartTime: string;
  lateToleranceMinutes: number;
  /** 0 = Sunday ... 6 = Saturday */
  workDays: number[];
  updatedAt: Timestamp;
}

export interface HolidayView {
  id: number;
  date: string;
  name: string;
}

export interface DailyStat {
  date: string;
  present: number;
  late: number;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
  name: string;
}

export interface AuthResult {
  accessToken: string;
  user: EmployeeView;
}
