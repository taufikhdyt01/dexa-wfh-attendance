import { env } from './env';

const timeZone = env('APP_TIMEZONE', 'Asia/Jakarta');
const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone });
const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dateTimeFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Calendar date (YYYY-MM-DD) in APP_TIMEZONE. */
export function calendarDate(at = new Date()): string {
  return dateFormatter.format(at);
}

/** "YYYY-MM-DD HH:mm:ss" in APP_TIMEZONE, for exports. */
export function localDateTime(at: Date | string): string {
  return dateTimeFormatter.format(new Date(at));
}

/** Calendar date `days` before `date` (YYYY-MM-DD in, YYYY-MM-DD out). */
export function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday, for a YYYY-MM-DD date. */
export function weekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

const toMinutes = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** True when `at` (local time) is after the work start time plus the tolerance. */
export function isLateAt(
  at: Date,
  workStartTime: string,
  toleranceMinutes: number,
): boolean {
  return (
    toMinutes(timeFormatter.format(at)) >
    toMinutes(workStartTime) + toleranceMinutes
  );
}
