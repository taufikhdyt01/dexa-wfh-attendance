import dayjs from 'dayjs'

export const formatDate = (value: string) => dayjs(value).format('ddd, D MMM YYYY')
export const formatTime = (value: string | null) => (value ? dayjs(value).format('HH:mm:ss') : '-')

/** Working duration between check-in and check-out, e.g. "8h 05m". */
export function formatDuration(from: string, to: string | null): string {
  if (!to) return '-'
  const minutes = Math.max(0, dayjs(to).diff(dayjs(from), 'minute'))
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}
