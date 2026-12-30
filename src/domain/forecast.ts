import * as z from 'zod'

import type { MomentAhead } from './moment.ts'

const HOUR = 3_600_000
const DAY = 24 * HOUR

/** Whole hours of one day, such as 8 to 18. */
export const hoursOutsideSchema = z
  .strictObject({ from: z.int().min(0).max(23), to: z.int().min(1).max(24) })
  .refine(({ from, to }) => from < to)

export type HoursOutside = z.infer<typeof hoursOutsideSchema>

export const USUAL_HOURS: HoursOutside = { from: 8, to: 18 }

/** The weather at one place. Times are in milliseconds since 1970, as `Date.now()` gives them. */
export const forecastSchema = z.strictObject({
  /** What to add to a time to get the clock at the place. */
  utcOffset: z.number(),
  hours: z.array(
    z.strictObject({
      startsAt: z.number(),
      /** Apparent temperature in °C, as the hour starts. */
      feelsLike: z.number(),
      /** Millimeters that fall in this hour. */
      precipitation: z.number(),
      isSnow: z.boolean(),
      /** From 0 to 100. */
      cloudCover: z.number(),
      isDay: z.boolean(),
    }),
  ),
})

export type Forecast = z.infer<typeof forecastSchema>
type ForecastHour = Forecast['hours'][number]

/** Less than this in an hour does not wet anyone. */
const WET_FROM = 0.2
/** The average cloud cover up to which it counts as sunny, and as partly cloudy. */
const SUNNY_UP_TO = 40
const PARTLY_CLOUDY_UP_TO = 80

/** What the weather brings in the hours outside. */
export type Outlook = HoursOutside & {
  coldest: number
  warmest: number
  sky: 'sunny' | 'clear-night' | 'partly-cloudy' | 'cloudy'
  /** The first hour with rain or snow, to the end of the last one. */
  wet?: HoursOutside & { kind: 'rain' | 'snow' | 'rain-and-snow' }
}

/**
 * The weather for what is left of these hours, on the clock of the place.
 *
 * @returns nothing unless the forecast covers every remaining hour.
 */
export function outlookFor(
  { utcOffset, hours }: Forecast,
  { isTomorrow, hours: outside }: Pick<MomentAhead, 'isTomorrow' | 'hours'>,
  now: number,
): Outlook | undefined {
  const dayOf = (time: number) => Math.floor((time + utcOffset) / DAY)
  const hourOf = (time: number) => Math.floor(((time + utcOffset) % DAY) / HOUR)
  const day = dayOf(now) + Number(isTomorrow)
  const currentHour = hourOf(now)
  // In another time zone the window can be over there but still open on the phone.
  const from =
    isTomorrow || currentHour >= outside.to ? outside.from : Math.max(outside.from, currentHour)
  const spent = hours.filter(
    ({ startsAt }) =>
      dayOf(startsAt) === day && hourOf(startsAt) >= from && hourOf(startsAt) < outside.to,
  )
  if (
    spent.length !== outside.to - from ||
    spent.some(({ startsAt }, index) => hourOf(startsAt) !== from + index)
  ) {
    return undefined
  }

  const temperatures = spent.map(({ feelsLike }) => feelsLike)
  const wet = wetHours(spent)
  const [firstWet] = wet
  const lastWet = wet.at(-1)

  return {
    from,
    to: outside.to,
    coldest: Math.min(...temperatures),
    warmest: Math.max(...temperatures),
    sky: skyOf(spent),
    ...(firstWet &&
      lastWet && {
        wet: {
          kind: kindOf(wet),
          from: hourOf(firstWet.startsAt),
          to: hourOf(lastWet.startsAt) + 1,
        },
      }),
  }
}

function wetHours(hours: readonly ForecastHour[]): ForecastHour[] {
  return hours.filter(({ precipitation }) => precipitation >= WET_FROM)
}

function kindOf(wet: readonly ForecastHour[]): 'rain' | 'snow' | 'rain-and-snow' {
  if (wet.every(({ isSnow }) => isSnow)) return 'snow'

  return wet.some(({ isSnow }) => isSnow) ? 'rain-and-snow' : 'rain'
}

function skyOf(hours: readonly ForecastHour[]): Outlook['sky'] {
  const clouds = hours.reduce((sum, { cloudCover }) => sum + cloudCover, 0) / hours.length

  if (clouds >= PARTLY_CLOUDY_UP_TO) return 'cloudy'
  if (clouds >= SUNNY_UP_TO) return 'partly-cloudy'

  return hours.some(({ isDay }) => isDay) ? 'sunny' : 'clear-night'
}
