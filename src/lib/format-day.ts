const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' })

/** `27 December 2026`, for a plain day such as `2026-12-27` or a moment such as `2026-12-27T09:00:00Z`. */
export function formatDay(iso: string): string {
  // A plain day has no time zone. Midnight here keeps it on the same day everywhere.
  return day.format(new Date(iso.includes('T') ? iso : `${iso}T00:00`))
}

const moment = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
})

/** `27 December at 18:40`, from milliseconds since 1970. */
export const formatMoment = (time: number): string => moment.format(time)
