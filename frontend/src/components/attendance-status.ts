import dayjs from 'dayjs'
import type { Attendance, Holiday, LeaveRequest, LeaveType, RequestStatus, WorkSchedule } from '../api/types'

export type DayKind = 'present' | 'working' | 'incomplete' | 'absent' | 'pending' | 'holiday' | 'leave' | 'off' | 'none'

export const DAY_KIND: Record<DayKind, { label: string; color: string }> = {
  present: { label: 'Present', color: 'success' },
  working: { label: 'Working', color: 'processing' },
  incomplete: { label: 'No clock-out', color: 'warning' },
  absent: { label: 'Absent', color: 'error' },
  pending: { label: 'Not clocked in', color: 'default' },
  holiday: { label: 'Holiday', color: 'purple' },
  leave: { label: 'On leave', color: 'cyan' },
  off: { label: 'Day off', color: 'default' },
  none: { label: '', color: 'default' },
}

export interface CalendarContext {
  schedule: WorkSchedule | undefined
  holidays: Map<string, string>
  /** Approved leave by date, YYYY-MM-DD */
  leaves: Map<string, LeaveRequest>
  /** First day the employee could have attended (account creation), YYYY-MM-DD */
  joinDate: string
  today: string
}

export const holidayMap = (holidays: Holiday[] | undefined) => new Map(holidays?.map((h) => [h.date, h.name]))

export const LEAVE_TYPE: Record<LeaveType, string> = {
  ANNUAL: 'Annual leave',
  SICK: 'Sick leave',
  PERMISSION: 'Permission',
}

/** Every date covered by the given (approved) leave requests. */
export function leaveMap(leaves: LeaveRequest[] | undefined) {
  const map = new Map<string, LeaveRequest>()
  for (const leave of leaves ?? []) {
    for (let d = dayjs(leave.startDate); !d.isAfter(leave.endDate, 'day'); d = d.add(1, 'day')) {
      map.set(d.format('YYYY-MM-DD'), leave)
    }
  }
  return map
}

/** What a calendar day means for one employee: worked, absent, holiday, day off, ... */
export function dayKind(date: string, record: Attendance | undefined, ctx: CalendarContext): DayKind {
  if (record) {
    if (record.clockOutAt) return 'present'
    return date === ctx.today ? 'working' : 'incomplete'
  }
  if (ctx.holidays.has(date)) return 'holiday'
  if (ctx.schedule && !ctx.schedule.workDays.includes(dayjs(date).day())) return 'off'
  if (ctx.leaves.has(date)) return 'leave'
  if (date > ctx.today || date < ctx.joinDate) return 'none'
  return date === ctx.today ? 'pending' : 'absent'
}

export interface MonthSummary {
  present: number
  late: number
  absent: number
  leave: number
  workMinutes: number
  /** Average clock-in time, HH:mm, or null without records */
  averageClockIn: string | null
}

/** Counts for every day of `month` up to today. */
export function summarizeMonth(month: dayjs.Dayjs, records: Attendance[], ctx: CalendarContext): MonthSummary {
  const byDate = new Map(records.map((r) => [r.attendanceDate, r]))
  let absent = 0
  let leave = 0
  for (let d = month.startOf('month'); d.isBefore(month.endOf('month')); d = d.add(1, 'day')) {
    const date = d.format('YYYY-MM-DD')
    const kind = dayKind(date, byDate.get(date), ctx)
    if (kind === 'absent') absent++
    if (kind === 'leave') leave++
  }
  const minutesOfDay = records.map((r) => dayjs(r.clockInAt).hour() * 60 + dayjs(r.clockInAt).minute())
  const avg = minutesOfDay.length ? Math.round(minutesOfDay.reduce((a, b) => a + b, 0) / minutesOfDay.length) : null
  return {
    present: records.length,
    late: records.filter((r) => r.isLate).length,
    absent,
    leave,
    workMinutes: records.reduce((sum, r) => sum + (r.workMinutes ?? 0), 0),
    averageClockIn:
      avg === null ? null : `${String(Math.floor(avg / 60)).padStart(2, '0')}:${String(avg % 60).padStart(2, '0')}`,
  }
}

export const REQUEST_STATUS: Record<RequestStatus, { color: string; label: string }> = {
  PENDING: { color: 'gold', label: 'Pending' },
  APPROVED: { color: 'success', label: 'Approved' },
  REJECTED: { color: 'error', label: 'Rejected' },
  CANCELLED: { color: 'default', label: 'Cancelled' },
}

export const STATUS_OPTIONS = (Object.keys(REQUEST_STATUS) as RequestStatus[]).map((value) => ({
  value,
  label: REQUEST_STATUS[value].label,
}))
