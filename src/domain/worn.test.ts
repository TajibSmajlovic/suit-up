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
import { isWornOn, lastWornOn, pastDays, wornOutfitOf, type WornOutfit } from './worn.ts'

const scarf = clothes('scarf', { type: 'scarf', warmth: 'medium' })

const outfit = {
  base: lightBlueShirt,
  bottom: beigeChinos,
  footwear: brownBoots,
  outer: blackRaincoat,
}

const wornOn = (day: string, changes: Partial<WornOutfit> = {}): WornOutfit => ({
  day,
  occasion: 'work',
  pieces: pieceIdsOf(outfit),
  accessories: [],
  ...changes,
})

test('the history starts with the newest day, and dresses from the outside in', () => {
  const withScarf = wornOn('2026-12-28', { accessories: idsOf(scarf) })
  const date = wornOn('2026-12-28', { occasion: 'date' })
  const items = [scarf, brownBoots, beigeChinos, lightBlueShirt, blackRaincoat]

  const days = pastDays([wornOn('2026-12-09'), date, withScarf], items)

  expect(days.map(({ day }) => day)).toEqual(['2026-12-28', '2026-12-09'])
  expect(days[0]?.outfits.map(({ worn }) => worn.occasion)).toEqual(['work', 'date'])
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

test('the last day of an item is the newest one, also for an accessory', () => {
  const worn = [
    wornOn('2026-12-20', { accessories: idsOf(scarf) }),
    wornOn('2026-12-27'),
    wornOn('2026-12-21'),
  ]

  expect(lastWornOn(lightBlueShirt.id, worn)).toBe('2026-12-27')
  expect(lastWornOn(scarf.id, worn)).toBe('2026-12-20')
  expect(lastWornOn(grayTrousers.id, worn)).toBeUndefined()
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
      choices: {},
      locked: [],
    },
  }
  const worn = [wornOutfitOf(look, '2026-12-28')]

  expect(isWornOn('2026-12-28', { ...look, accessories: [] }, worn)).toBe(true)
  expect(isWornOn('2026-12-29', look, worn)).toBe(false)
  expect(
    isWornOn('2026-12-28', { ...look, outfit: { ...outfit, bottom: grayTrousers } }, worn),
  ).toBe(false)
})
