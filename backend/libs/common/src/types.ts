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

export interface AttendanceView {
  id: number;
  employeeId: number;
  attendanceDate: string;
  checkInAt: Timestamp;
  checkInPhoto: string;
  checkOutAt: Timestamp | null;
  checkOutPhoto: string | null;
  notes: string | null;
  employee?: Pick<EmployeeView, 'id' | 'employeeCode' | 'fullName' | 'department' | 'position'> | null;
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
