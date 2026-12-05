export const SERVICES = {
  AUTH: 'AUTH_SERVICE',
  EMPLOYEE: 'EMPLOYEE_SERVICE',
  ATTENDANCE: 'ATTENDANCE_SERVICE',
} as const;

export const PATTERNS = {
  AUTH_LOGIN: 'auth.login',

  EMPLOYEE_CREATE: 'employee.create',
  EMPLOYEE_FIND_ALL: 'employee.find_all',
  EMPLOYEE_FIND_ONE: 'employee.find_one',
  EMPLOYEE_FIND_BY_IDS: 'employee.find_by_ids',
  EMPLOYEE_UPDATE: 'employee.update',
  EMPLOYEE_REMOVE: 'employee.remove',
  EMPLOYEE_VALIDATE_CREDENTIALS: 'employee.validate_credentials',

  ATTENDANCE_CHECK_IN: 'attendance.check_in',
  ATTENDANCE_CHECK_OUT: 'attendance.check_out',
  ATTENDANCE_TODAY: 'attendance.today',
  ATTENDANCE_FIND_ALL: 'attendance.find_all',
} as const;

export enum Role {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
}
