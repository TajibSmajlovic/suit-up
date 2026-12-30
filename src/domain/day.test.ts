import { describe, expect, test } from 'vitest'

import { dayFor, type Day } from './day.ts'
import type { Forecast } from './forecast.ts'
import type { Part } from './moment.ts'
import { NO_PLANS, suitUp, withOccasion, withPlan, type Plans } from './plan.ts'
import {
  beigeChinos,
  blackShoes,
  burgundySweater,
  clothes,
  idsOf,
  lightBlueShirt,
  navySweater,
} from './test-clothes.ts'

const HOUR = 3_600_000
/** The first one of a day on UTC. */
const midnight = 20_815 * 24 * HOUR

/** 10° today and 20° tomorrow, dry, at a place on UTC. */
const forecast: Forecast = {
  utcOffset: 0,
  hours: Array.from({ length: 48 }, (_, hour) => ({
    startsAt: midnight + hour * HOUR,
    feelsLike: hour < 24 ? 10 : 20,
    precipitation: 0,
    isSnow: false,
    cloudCover: 100,
    isDay: true,
  })),
}

const whiteShirt = clothes('white shirt', { type: 'shirt', warmth: 'light', formality: 4 })
const items = [lightBlueShirt, whiteShirt, navySweater, burgundySweater, beigeChinos, blackShoes]

const monday = { yesterday: '2026-12-27', today: '2026-12-28', tomorrow: '2026-12-29' }
const tuesday = { yesterday: '2026-12-28', today: '2026-12-29', tomorrow: '2026-12-30' }

type Known = Parameters<typeof dayFor>[0]

/** Hour 31 is seven in the morning of 29 December. */
const dayAt = (hour: number, saved: Plans = NO_PLANS, changes: Partial<Known> = {}) =>
  dayFor({
    items: items,
    worn: [],
    saved,
    forecast,
    outside: { from: 8, to: 18 },
    clock: { ...(hour < 24 ? monday : tuesday), hour: hour % 24 },
    now: midnight + hour * HOUR,
    ...changes,
  })

const nameOf = ({ moment }: Pick<Day, 'moment'>) =>
  `${moment.isTomorrow ? 'tomorrow' : 'today'} ${moment.part}`

function find({ ahead }: Day, name: string) {
  const planned = ahead.find((other) => nameOf(other) === name)
  if (!planned) throw new Error(`Nothing can be planned for ${name}.`)

  return planned
}

/** Opens a part of a day at that hour and taps Suit up. */
function suitUpFor(name: string, hour: number, saved: Plans = NO_PLANS): Plans {
  const { plan, conditions } = find(dayAt(hour, saved), name)

  return withPlan(saved, suitUp(plan, conditions, 0).plan, monday)
}

describe('Today opens', () => {
  test('with today while the hours outside last, and with tomorrow after them', () => {
    expect(nameOf(dayAt(7))).toBe('today day')
    expect(nameOf(dayAt(17))).toBe('today day')
    expect(nameOf(dayAt(18))).toBe('tomorrow day')
    expect(dayAt(18).outlook).toMatchObject({ coldest: 20 })
  })

  test('with the chosen day or night until midnight', () => {
    const saved = withPlan(NO_PLANS, find(dayAt(9), 'tomorrow night').plan, monday)

    expect(nameOf(dayAt(9, saved))).toBe('tomorrow night')
    expect(nameOf(dayAt(20, saved))).toBe('tomorrow night')
    expect(nameOf(dayAt(31, saved))).toBe('today day')
  })

  test('with tonight in the evening, when there is an outfit for it', () => {
    const saved = suitUpFor('today day', 9, suitUpFor('today night', 9))

    expect(nameOf(dayAt(9, saved))).toBe('today day')
    expect(nameOf(dayAt(18, saved))).toBe('today night')
  })
})

test('the outfit for tomorrow is there in the morning', () => {
  const saved = suitUpFor('tomorrow day', 20)
  const evening = dayAt(20, saved)
  const morning = dayAt(31, saved)

  expect(evening.look).toBeDefined()
  expect(nameOf(morning)).toBe('today day')
  expect(morning.look?.outfit).toEqual(evening.look?.outfit)
})

const wearIn = (part: Part, daysAgo: number, pieces = {}) => ({
  part,
  daysAgo,
  pieces,
  accessories: [],
})

test('for tomorrow, what was worn today is a day old', () => {
  const day = dayAt(9, NO_PLANS, { worn: [wearIn('day', 0)] })

  expect(find(day, 'today day').conditions.worn).toMatchObject([{ daysAgo: 0 }])
  expect(find(day, 'today night').conditions.worn).toMatchObject([{ daysAgo: 0 }])
  expect(find(day, 'tomorrow day').conditions.worn).toMatchObject([{ daysAgo: 1 }])
})

test('a plan counts as worn for what comes after it, until something else is confirmed', () => {
  const saved = suitUpFor('today day', 9)
  const { pieces } = saved.plans[0]?.suggestions.work ?? {}
  const other = { base: whiteShirt.id }

  expect(find(dayAt(9, saved), 'today day').conditions.worn).toEqual([])
  expect(find(dayAt(20, saved), 'today night').conditions.worn).toMatchObject([
    { pieces, daysAgo: 0 },
  ])
  expect(find(dayAt(20, saved), 'tomorrow day').conditions.worn).toMatchObject([
    { pieces, daysAgo: 1 },
  ])
  const confirmed = dayAt(20, saved, { worn: [wearIn('day', 0, other)] })
  expect(find(confirmed, 'today night').conditions.worn).toMatchObject([{ pieces: other }])
  expect(find(dayAt(31, saved), 'today day').conditions.worn).toEqual([])
})

test('the tops of the other outfit on the same day are seen already', () => {
  const pieces = { base: lightBlueShirt.id, middle: navySweater.id, bottom: beigeChinos.id }
  const day = dayAt(9, NO_PLANS, { worn: [wearIn('day', 0, pieces), wearIn('night', 1, pieces)] })

  expect(find(day, 'today night').conditions.seenTops).toEqual(idsOf(lightBlueShirt, navySweater))
  expect(find(day, 'today day').conditions.seenTops).toEqual([])
  expect(find(day, 'tomorrow night').conditions.seenTops).toEqual([])
})

test('without a forecast, the plan is for a dry day at 15°', () => {
  const saved = withPlan(NO_PLANS, withOccasion(dayAt(9).plan, 'relax'), monday)
  const { outlook, conditions, plan } = dayAt(9, saved, { forecast: undefined })

  expect(outlook).toBeUndefined()
  expect(conditions.weather).toEqual({ coldest: 15, warmest: 15, sky: 'cloudy' })
  expect(plan).toMatchObject({ day: '2026-12-28', part: 'day', occasion: 'relax' })
})
