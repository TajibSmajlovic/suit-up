import { expect, test } from 'vitest'

import type { Item } from './item.ts'
import { pieceIdsOf } from './outfit.ts'
import type { Look } from './plan.ts'
import {
  beigeChinos,
  blackRaincoat,
  brownBoots,
  clothes,
  grayTrousers,
  idsOf,
  lightBlueShirt,
  namesOf,
} from './test-clothes.ts'
import { isWornOn, pastDays, wearByItem, wornOutfitOf, type WornOutfit } from './worn.ts'

const scarf = clothes('scarf', { type: 'scarf', warmth: 'medium' })

const outfit = {
  base: lightBlueShirt,
  bottom: beigeChinos,
  footwear: brownBoots,
  outer: blackRaincoat,
}

const wornOn = (day: string, changes: Partial<WornOutfit> = {}): WornOutfit => ({
  day,
  part: 'day',
  occasion: 'work',
  pieces: pieceIdsOf(outfit),
  accessories: [],
  ...changes,
})

test('the history starts with the newest day, and dresses from the outside in', () => {
  const withScarf = wornOn('2026-12-28', { accessories: idsOf(scarf) })
  const date = wornOn('2026-12-28', { occasion: 'date' })
  const workAtNight = wornOn('2026-12-28', { part: 'night' })
  const items = [scarf, brownBoots, beigeChinos, lightBlueShirt, blackRaincoat]

  const days = pastDays([wornOn('2026-12-09'), workAtNight, date, withScarf], items)

  expect(days.map(({ day }) => day)).toEqual(['2026-12-28', '2026-12-09'])
  expect(days[0]?.outfits.map(({ worn }) => [worn.part, worn.occasion])).toEqual([
    ['day', 'work'],
    ['day', 'date'],
    ['night', 'work'],
  ])
  expect(namesOf(days[0]?.outfits[0]?.pieces ?? [])).toEqual([
    'black raincoat',
    'light blue shirt',
    'beige chinos',
    'brown boots',
  ])
  expect(namesOf(days[0]?.outfits[0]?.accessories ?? [])).toEqual(['scarf'])
})

const historyWith = (items: Item[]) => pastDays([wornOn('2026-12-28')], items)

test('a deleted item is counted, and an outfit without any item is left out', () => {
  expect(historyWith([lightBlueShirt])[0]?.outfits[0]).toMatchObject({ deleted: 3 })
  expect(historyWith([])).toEqual([])
})

test('counts days across occasions, including accessories and the edges of the month', () => {
  const wear = { pieces: pieceIdsOf(outfit), accessories: idsOf(scarf) }
  const worn = [
    { ...wear, daysAgo: 29 },
    { ...wear, daysAgo: 0, accessories: [] },
    { ...wear, daysAgo: 1 },
    { ...wear, daysAgo: 1 },
    { ...wear, daysAgo: 30 },
  ]
  const stats = wearByItem(worn)
  expect(stats.get(lightBlueShirt.id)).toEqual({ lastDaysAgo: 0, recent: 3, total: 4 })
  expect(stats.get(scarf.id)).toEqual({ lastDaysAgo: 1, recent: 2, total: 3 })
  expect(stats.get(grayTrousers.id)).toBeUndefined()
})

test('an outfit stays worn when the weather changes its accessories, and not with other clothes', () => {
  const look: Look = {
    outfit,
    accessories: [scarf],
    situation: {
      items: [],
      occasion: 'work',
      weather: { coldest: 4, warmest: 8, sky: 'cloudy' },
      worn: [],
      seenTops: [],
      choices: {},
      locked: [],
    },
  }
  const day = { day: '2026-12-28', part: 'day' } as const
  const worn = [wornOutfitOf(look, day)]

  expect(isWornOn(day, { ...look, accessories: [] }, worn)).toBe(true)
  expect(isWornOn({ ...day, day: '2026-12-29' }, look, worn)).toBe(false)
  expect(isWornOn({ ...day, part: 'night' }, look, worn)).toBe(false)
  expect(isWornOn(day, { ...look, outfit: { ...outfit, bottom: grayTrousers } }, worn)).toBe(false)
})
