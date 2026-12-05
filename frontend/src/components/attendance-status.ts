import dayjs from 'dayjs'
import type { Attendance, Holiday, WorkSchedule } from '../api/types'

export type DayKind = 'present' | 'working' | 'incomplete' | 'absent' | 'pending' | 'holiday' | 'off' | 'none'

export const DAY_KIND: Record<DayKind, { label: string; color: string }> = {
  present: { label: 'Present', color: 'success' },
  working: { label: 'Working', color: 'processing' },
  incomplete: { label: 'No clock-out', color: 'warning' },
  absent: { label: 'Absent', color: 'error' },
  pending: { label: 'Not clocked in', color: 'default' },
  holiday: { label: 'Holiday', color: 'purple' },
  off: { label: 'Day off', color: 'default' },
  none: { label: '', color: 'default' },
}

export interface CalendarContext {
  schedule: WorkSchedule | undefined
  holidays: Map<string, string>
  /** First day the employee could have attended (account creation), YYYY-MM-DD */
  joinDate: string
  today: string
}

export const holidayMap = (holidays: Holiday[] | undefined) => new Map(holidays?.map((h) => [h.date, h.name]))

/** What a calendar day means for one employee: worked, absent, holiday, day off, ... */
export function dayKind(date: string, record: Attendance | undefined, ctx: CalendarContext): DayKind {
  if (record) {
    if (record.clockOutAt) return 'present'
    return date === ctx.today ? 'working' : 'incomplete'
  }
  if (ctx.holidays.has(date)) return 'holiday'
  if (ctx.schedule && !ctx.schedule.workDays.includes(dayjs(date).day())) return 'off'
  if (date > ctx.today || date < ctx.joinDate) return 'none'
  return date === ctx.today ? 'pending' : 'absent'
}

export interface MonthSummary {
  present: number
  late: number
  absent: number
  workMinutes: number
  /** Average clock-in time, HH:mm, or null without records */
  averageClockIn: string | null
}

/** Counts for every day of `month` up to today. */
export function summarizeMonth(month: dayjs.Dayjs, records: Attendance[], ctx: CalendarContext): MonthSummary {
  const byDate = new Map(records.map((r) => [r.attendanceDate, r]))
  let absent = 0
  for (let d = month.startOf('month'); d.isBefore(month.endOf('month')); d = d.add(1, 'day')) {
    const date = d.format('YYYY-MM-DD')
    if (dayKind(date, byDate.get(date), ctx) === 'absent') absent++
  }
  const minutesOfDay = records.map((r) => dayjs(r.clockInAt).hour() * 60 + dayjs(r.clockInAt).minute())
  const avg = minutesOfDay.length
    ? Math.round(minutesOfDay.reduce((a, b) => a + b, 0) / minutesOfDay.length)
    : null
  return {
    present: records.length,
    late: records.filter((r) => r.isLate).length,
    absent,
    workMinutes: records.reduce((sum, r) => sum + (r.workMinutes ?? 0), 0),
    averageClockIn:
      avg === null ? null : `${String(Math.floor(avg / 60)).padStart(2, '0')}:${String(avg % 60).padStart(2, '0')}`,
  }
}
