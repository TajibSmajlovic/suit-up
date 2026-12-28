import { queryOptions, skipToken } from '@tanstack/react-query'
import * as z from 'zod'

import { forecastSchema, type Forecast } from '@/domain/forecast.ts'
import type { Place } from '@/domain/place.ts'

import { askOpenMeteo, FORECAST_ADDRESS } from './open-meteo.ts'

const HOUR = 3_600_000
const SAVED_FORECASTS = 'suitup-forecasts'

type Position = Pick<Place, 'latitude' | 'longitude'>

/**
 * Starts from the last known forecast and asks for a new one when it is older than an hour. When that
 * fails, the query has both the error and the last known forecast. Without a place there is none.
 */
export function forecastQuery(place: Position | undefined) {
  const position = place && { latitude: place.latitude, longitude: place.longitude }

  return queryOptions({
    queryKey: ['forecast', position],
    queryFn: position
      ? async ({ signal }): Promise<Forecast> => {
          const forecast = await requestForecast(position, signal)
          saveForecast(position, { forecast, receivedAt: Date.now() })

          return forecast
        }
      : skipToken,
    initialData: () => position && findSaved(position)?.forecast,
    initialDataUpdatedAt: () => position && findSaved(position)?.receivedAt,
    staleTime: HOUR,
    refetchOnReconnect: true,
  })
}

const list = z.array(z.number())
const answerSchema = z.object({
  utc_offset_seconds: z.number(),
  hourly: z.object({
    time: list,
    apparent_temperature: list,
    precipitation: list,
    weather_code: list,
    cloud_cover: list,
    is_day: list,
  }),
})

/** Snowfall, snow grains and snow showers, in the WMO codes that Open-Meteo uses. */
const SNOW_CODES: ReadonlySet<number | undefined> = new Set([71, 73, 75, 77, 85, 86])

/** Today and the next two days, so that a phone without a connection still knows tomorrow. */
export async function requestForecast(
  { latitude, longitude }: Position,
  signal: AbortSignal,
): Promise<Forecast> {
  const answer = await askOpenMeteo(
    FORECAST_ADDRESS,
    {
      latitude: String(latitude),
      longitude: String(longitude),
      hourly: 'apparent_temperature,precipitation,weather_code,cloud_cover,is_day',
      timezone: 'auto',
      timeformat: 'unixtime',
      forecast_days: '3',
    },
    signal,
  )
  const { utc_offset_seconds: offset, hourly } = answerSchema.parse(answer)

  return forecastSchema.parse({
    utcOffset: offset * 1000,
    hours: hourly.time.slice(0, -1).map((time, index) => ({
      startsAt: time * 1000,
      feelsLike: hourly.apparent_temperature[index],
      // What falls is given for the hour before, so this hour's rain is in the next one.
      precipitation: hourly.precipitation[index + 1],
      isSnow: SNOW_CODES.has(hourly.weather_code[index + 1]),
      cloudCover: hourly.cloud_cover[index],
      isDay: hourly.is_day[index] === 1,
    })),
  })
}

const savedForecastSchema = z.strictObject({ receivedAt: z.number(), forecast: forecastSchema })
const savedForecastsSchema = z.record(z.string(), savedForecastSchema)

type SavedForecast = z.infer<typeof savedForecastSchema>

/** One forecast for each place. Those whose last hour is over go away. */
export function saveForecast(position: Position, saved: SavedForecast): void {
  const useful = Object.entries(readSaved()).filter(([, { forecast }]) =>
    forecast.hours.some(({ startsAt }) => startsAt > Date.now()),
  )

  localStorage.setItem(
    SAVED_FORECASTS,
    JSON.stringify({ ...Object.fromEntries(useful), [keyOf(position)]: saved }),
  )
}

export function forgetForecasts(): void {
  localStorage.removeItem(SAVED_FORECASTS)
}

function findSaved(position: Position): SavedForecast | undefined {
  return readSaved()[keyOf(position)]
}

/** What an older version of the app wrote in another shape counts as nothing. A new forecast replaces it. */
function readSaved(): Record<string, SavedForecast> {
  const saved: unknown = JSON.parse(localStorage.getItem(SAVED_FORECASTS) ?? '{}')

  return savedForecastsSchema.safeParse(saved).data ?? {}
}

const keyOf = ({ latitude, longitude }: Position) => `${latitude},${longitude}`
