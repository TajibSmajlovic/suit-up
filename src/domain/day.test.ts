import { expect, test } from 'vitest'

import { dayFor } from './day.ts'
import type { Forecast } from './forecast.ts'
import { EMPTY_PLAN, suitUp, withOccasion } from './plan.ts'
import { beigeChinos, blackShoes, lightBlueShirt, navySweater } from './test-clothes.ts'

const HOUR = 3_600_000
const midnight = 20_552 * 24 * HOUR
const at = (hour: number) => midnight + hour * HOUR

/** 10° today and 20° tomorrow, dry, at a place on UTC. */
const forecast: Forecast = {
  utcOffset: 0,
  hours: Array.from({ length: 48 }, (_, hour) => ({
    startsAt: at(hour),
    feelsLike: hour < 24 ? 10 : 20,
    precipitation: 0,
    isSnow: false,
    cloudCover: 100,
    isDay: true,
  })),
}

const dayAt = (hour: number, saved = EMPTY_PLAN) =>
  dayFor({
    items: [],
    worn: [{ pieces: {}, accessories: [], daysAgo: 0 }],
    saved,
    forecast,
    outside: { from: 8, to: 18 },
    now: at(hour),
    midnight: at(24),
  })

test('in the evening, the day is tomorrow, or tonight when the owner goes out', () => {
  const evening = dayAt(20)
  expect(evening.outlook).toMatchObject({ isTomorrow: true, coldest: 20 })

  const goingOut = dayAt(20, evening.switched)
  expect(goingOut.outlook).toMatchObject({ isTomorrow: false, from: 20, to: 24, coldest: 10 })
  expect(goingOut.plan).toMatchObject({ dayEndsAt: at(24), isForTonight: true })

  expect(dayAt(20, goingOut.switched).outlook).toMatchObject({ isTomorrow: true })
})

test('for tomorrow, what was worn today is a day old', () => {
  const evening = dayAt(20)

  expect(dayAt(9).conditions.worn).toEqual([{ pieces: {}, accessories: [], daysAgo: 0 }])
  expect(evening.conditions.worn).toEqual([{ pieces: {}, accessories: [], daysAgo: 1 }])
  expect(dayAt(20, evening.switched).conditions.worn).toEqual([
    { pieces: {}, accessories: [], daysAgo: 0 },
  ])
})

test('the plan for tonight is over in the morning', () => {
  const tonight = dayAt(20).switched
  const morning = dayAt(32, tonight)

  expect(morning.plan).toMatchObject({ dayEndsAt: at(48), isForTonight: false })
  expect(morning.switched).toBeUndefined()
})

test('the plan for tomorrow is still there after the clocks change overnight', () => {
  const items = [lightBlueShirt, navySweater, beigeChinos, blackShoes]
  const dayIn = (utcOffset: number, hour: number, saved = EMPTY_PLAN) =>
    dayFor({
      items,
      worn: [],
      saved,
      forecast: { ...forecast, utcOffset },
      outside: { from: 8, to: 18 },
      now: at(hour),
      midnight: at(24),
    })
  const evening = dayIn(2 * HOUR, 18)
  const { plan } = suitUp(evening.plan, evening.conditions, 0)
  const morning = dayIn(HOUR, 31, plan)

  expect(plan.suggestions.work?.pieces.base).toBe(lightBlueShirt.id)
  expect(morning.plan.suggestions).toEqual(plan.suggestions)
  expect(dayIn(HOUR, 18 + 24, morning.plan).plan.suggestions).toEqual({})
})

test('without a forecast, the plan is for a dry day at 15°', () => {
  const day = dayFor({
    items: [],
    worn: [],
    saved: withOccasion(EMPTY_PLAN, 'date'),
    forecast: undefined,
    outside: { from: 8, to: 18 },
    now: at(9),
    midnight: at(24),
  })

  expect(day).toEqual({
    plan: { dayEndsAt: at(24), isForTonight: false, occasion: 'date', suggestions: {} },
    conditions: { items: [], weather: { coldest: 15, warmest: 15, sky: 'cloudy' }, worn: [] },
    outlook: undefined,
    switched: undefined,
  })
})
