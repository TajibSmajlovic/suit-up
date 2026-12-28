import { describe, expect, test } from 'vitest'

import { outlookFor, tonight, type Forecast } from './forecast.ts'

const HOUR = 3_600_000
/** Midnight at a place that is two hours ahead of UTC. */
const MIDNIGHT = 20_552 * 24 * HOUR - 2 * HOUR
const at = (hour: number, minute = 0) => MIDNIGHT + (hour + minute / 60) * HOUR

type Changes = Partial<Omit<Forecast['hours'][number], 'startsAt'>>

/** Two dry, cloudy days at 10°, except for these hours. Tomorrow's 8:00 is hour 32. */
function forecastWith(changes: Record<number, Changes>): Forecast {
  const hours = Array.from({ length: 48 }, (_, hour) => ({
    startsAt: at(hour),
    feelsLike: 10,
    precipitation: 0,
    isSnow: false,
    cloudCover: 100,
    isDay: hour % 24 >= 6 && hour % 24 < 20,
    ...changes[hour],
  }))

  return { utcOffset: 2 * HOUR, hours }
}

const outside = { from: 8, to: 18 }
const rain = { precipitation: 1 }
const snow = { precipitation: 1, isSnow: true }

describe('the hours that count', () => {
  const forecast = forecastWith({
    7: { feelsLike: -5 },
    8: { feelsLike: 3 },
    17: { feelsLike: 14 },
  })

  test('in the morning, all of them and nothing around them', () => {
    expect(outlookFor(forecast, outside, at(6))).toEqual({
      isTomorrow: false,
      dayEndsAt: at(24),
      from: 8,
      to: 18,
      coldest: 3,
      warmest: 14,
      sky: 'cloudy',
    })
  })

  test('during the day, what is left of them', () => {
    expect(outlookFor(forecast, outside, at(12, 50))).toMatchObject({ from: 12, coldest: 10 })
  })

  test('when they are over, those of tomorrow', () => {
    expect(outlookFor(forecast, outside, at(18))).toMatchObject({
      isTomorrow: true,
      dayEndsAt: at(48),
      from: 8,
      coldest: 10,
      warmest: 10,
    })
  })

  test('for going out tonight, from now to midnight', () => {
    const evening = forecastWith({ 19: { feelsLike: 2 }, 23: { feelsLike: -4 }, 24: rain })

    expect(tonight(evening, at(20, 30))).toEqual({
      isTomorrow: false,
      dayEndsAt: at(24),
      from: 20,
      to: 24,
      coldest: -4,
      warmest: 10,
      sky: 'cloudy',
    })
  })

  test('none, when the forecast is too old', () => {
    expect(outlookFor(forecast, outside, at(48))).toBeUndefined()
  })
})

test.each([
  { falls: 'later', hours: { 15: rain, 16: rain }, wet: { kind: 'rain', from: 15, to: 17 } },
  { falls: 'with a break', hours: { 9: rain, 14: rain }, wet: { kind: 'rain', from: 9, to: 15 } },
  { falls: 'as snow', hours: { 8: snow }, wet: { kind: 'snow', from: 8, to: 9 } },
  {
    falls: 'as both',
    hours: { 8: snow, 9: rain },
    wet: { kind: 'rain-and-snow', from: 8, to: 10 },
  },
  { falls: 'outside these hours', hours: { 7: rain, 18: rain }, wet: undefined },
  { falls: 'as a few drops', hours: { 10: { precipitation: 0.1 } }, wet: undefined },
])('it falls $falls', ({ hours, wet }) => {
  expect(outlookFor(forecastWith(hours), outside, at(6))?.wet).toEqual(wet)
})

test.each([
  { cloudCover: 20, from: 12, sky: 'sunny' },
  { cloudCover: 20, from: 21, sky: 'clear-night' },
  { cloudCover: 60, from: 12, sky: 'partly-cloudy' },
])('$cloudCover % clouds from $from:00 is $sky', ({ cloudCover, from, sky }) => {
  const forecast = forecastWith({ [from]: { cloudCover } })

  expect(outlookFor(forecast, { from, to: from + 1 }, at(6))?.sky).toBe(sky)
})
