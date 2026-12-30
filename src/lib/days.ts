import { copy } from './copy.ts'
import { formatDay } from './format-day.ts'

const DAY = 86_400_000

/** The day that the calendar of this phone shows at that time, such as `2026-12-28`. */
export const dayOn = (time: number): string => new Date(time).toLocaleDateString('sv')

/** The days around that time and its hour, as this phone shows them. */
export function clockAt(time: number) {
  const date = new Date(time)
  const dayIn = (days: number) => dayOn(new Date(time).setDate(date.getDate() + days))

  return { yesterday: dayIn(-1), today: dayIn(0), tomorrow: dayIn(1), hour: date.getHours() }
}

/** Both days are plain, so a change to summer time between them does not matter. */
export const daysBetween = (day: string, later: string): number =>
  (Date.parse(later) - Date.parse(day)) / DAY

export const nameDaysAgo = (daysAgo: number, today: string): string =>
  namePastDay(new Date(Date.parse(today) - daysAgo * DAY).toISOString().slice(0, 10), today)

/** `today`, `yesterday`, `Friday 25 December`, or `26 December 2025` from another year. */
export function namePastDay(day: string, today: string): string {
  const daysAgo = daysBetween(day, today)
  if (daysAgo === 0) return copy.days.today
  if (daysAgo === 1) return copy.days.yesterday

  return day.slice(0, 4) === today.slice(0, 4) ? inThisYear.format(Date.parse(day)) : formatDay(day)
}

const inThisYear = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})
