import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { placeSchema } from '@/domain/place.ts'

import { forecastQuery } from './forecast.ts'

const HOUR = 3_600_000
const place = placeSchema.parse({ name: 'Vienna', latitude: 48.208_49, longitude: 16.372_08 })

const START = 1_775_808_000

/** As Open-Meteo writes it, for three hours. */
const ANSWER = {
  utc_offset_seconds: 3600,
  timezone: 'Europe/Vienna',
  hourly: {
    time: [START, START + 3600, START + 7200],
    apparent_temperature: [3.4, 5, 6],
    precipitation: [9, 0, 0.7],
    weather_code: [61, 3, 73],
    cloud_cover: [80, 40, 0],
    is_day: [0, 1, 1],
  },
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'], now: START * 1000 })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('rain belongs to the hour in which it falls, and the position is sent to about 1 km', async () => {
  const request = vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(ANSWER))

  const { hours, utcOffset } = await new QueryClient().fetchQuery(forecastQuery(place))

  expect(utcOffset).toBe(HOUR)
  expect(hours).toEqual([
    {
      startsAt: START * 1000,
      feelsLike: 3.4,
      precipitation: 0,
      isSnow: false,
      cloudCover: 80,
      isDay: false,
    },
    {
      startsAt: (START + 3600) * 1000,
      feelsLike: 5,
      precipitation: 0.7,
      isSnow: true,
      cloudCover: 40,
      isDay: true,
    },
  ])
  expect(request).toHaveBeenCalledWith(
    'https://api.open-meteo.com/v1/forecast?latitude=48.21&longitude=16.37&hourly=apparent_temperature%2Cprecipitation%2Cweather_code%2Ccloud_cover%2Cis_day&timezone=auto&timeformat=unixtime&forecast_days=3',
    expect.anything(),
  )
})

test('the last known forecast stays through a restart, and is replaced when it is old', async () => {
  const request = vi.spyOn(window, 'fetch').mockResolvedValueOnce(Response.json(ANSWER))
  const known = await new QueryClient().fetchQuery(forecastQuery(place))

  vi.setSystemTime(Date.now() + HOUR / 2)
  await expect(new QueryClient().fetchQuery(forecastQuery(place))).resolves.toEqual(known)
  expect(request).toHaveBeenCalledOnce()

  vi.setSystemTime(Date.now() + HOUR)
  request.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const offline = new QueryClient()
  await expect(offline.fetchQuery(forecastQuery(place))).rejects.toThrow('Failed to fetch')
  expect(offline.getQueryData(forecastQuery(place).queryKey)).toEqual(known)
})
