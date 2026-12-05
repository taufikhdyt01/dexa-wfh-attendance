import dayjs from 'dayjs'
import type { Attendance } from '../api/types'

export const formatDate = (value: string) => dayjs(value).format('ddd, D MMM YYYY')
export const formatTime = (value: string | null | undefined) => (value ? dayjs(value).format('HH:mm') : '-')

/** "8h 05m" */
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '-'
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

/** Break and net work time up to `now`, so the numbers keep ticking while the day is in progress. */
export function liveDurations(record: Attendance, now = dayjs()) {
  // The browser clock can trail the server by a few seconds; never let that show negative durations.
  const latest = [record.clockInAt, ...record.breaks.flatMap((b) => [b.startedAt, b.endedAt ?? b.startedAt])].reduce(
    (max, t) => (dayjs(t).isAfter(max) ? dayjs(t) : max),
    now,
  )
  const end = record.clockOutAt ? dayjs(record.clockOutAt) : latest
  const breakMs = record.breaks.reduce(
    (sum, b) => sum + (b.endedAt ? dayjs(b.endedAt) : end).diff(dayjs(b.startedAt)),
    0,
  )
  return {
    breakMinutes: Math.floor(breakMs / 60_000),
    workMinutes: Math.max(0, Math.floor((end.diff(dayjs(record.clockInAt)) - breakMs) / 60_000)),
    onBreak: !record.clockOutAt && record.breaks.some((b) => !b.endedAt),
  }
}
