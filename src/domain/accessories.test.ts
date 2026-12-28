import { describe, expect, test } from 'vitest'

import { chooseAccessories } from './accessories.ts'
import type { Item } from './item.ts'
import type { Weather } from './outfit-score.ts'
import type { Outfit } from './outfit.ts'
import type { Situation } from './situation.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  clothes,
  idsOf,
  lightBlueShirt,
  namesOf,
  whiteTShirt,
} from './test-clothes.ts'

const woolHat = clothes('wool hat', { type: 'hat', warmth: 'warm' })
const cap = clothes('cap', { type: 'hat', warmth: 'light' })
const scarf = clothes('scarf', { type: 'scarf', warmth: 'medium' })
const gloves = clothes('gloves', { type: 'gloves', warmth: 'medium' })
const blackBelt = clothes('black belt', { type: 'belt' })
const brownBelt = clothes('brown belt', { type: 'belt', primaryColor: 'brown' })
const sunglasses = clothes('sunglasses', { type: 'glasses' })
const steelWatch = clothes('steel watch', { type: 'watch', primaryColor: 'gray' })
const brownWatch = clothes('brown watch', { type: 'watch', primaryColor: 'brown' })
const bag = clothes('bag', { type: 'bag', occasions: ['work'] })
const umbrella = clothes('umbrella', { type: 'umbrella' })

const items = [
  woolHat,
  cap,
  scarf,
  gloves,
  blackBelt,
  brownBelt,
  sunglasses,
  steelWatch,
  brownWatch,
  bag,
  umbrella,
]

const outfit: Outfit = { base: lightBlueShirt, bottom: beigeChinos, footwear: brownBoots }

const sunny: Weather = { coldest: 15, warmest: 20, sky: 'sunny' }
const cloudy: Weather = { ...sunny, sky: 'cloudy' }
const rainy: Weather = { ...cloudy, wet: { kind: 'rain', from: 8, to: 18 } }

function accessoriesFor(changes: Partial<Situation> = {}, worn = outfit) {
  const situation: Situation = {
    items,
    occasion: 'work',
    weather: cloudy,
    worn: [],
    choices: {},
    locked: [],
    ...changes,
  }

  return namesOf(chooseAccessories(worn, situation, []))
}

describe('without a word from the owner', () => {
  test.each([
    { coldest: 9, worn: [] },
    { coldest: 7, worn: ['scarf'] },
    { coldest: 3, worn: ['wool hat', 'scarf'] },
    { coldest: 1, worn: ['wool hat', 'scarf', 'gloves'] },
  ])('at $coldest° against the cold: $worn', ({ coldest, worn }) => {
    const weather = { ...cloudy, coldest }

    expect(accessoriesFor({ weather, items: [woolHat, cap, scarf, gloves] })).toEqual(worn)
  })

  test('the sun asks for a cap and sunglasses', () => {
    expect(accessoriesFor({ weather: sunny })).toEqual(
      expect.arrayContaining(['cap', 'sunglasses']),
    )
    expect(accessoriesFor()).not.toContain('sunglasses')
  })

  test('the belt has the color of the footwear, and the watch that of the belt', () => {
    expect(accessoriesFor()).toEqual(['brown belt', 'brown watch', 'bag'])
    expect(accessoriesFor({}, { ...outfit, footwear: blackShoes })).toContain('black belt')
  })

  test('the umbrella stays at home when the coat keeps the rain out', () => {
    expect(accessoriesFor({ weather: rainy })).toContain('umbrella')
    expect(accessoriesFor({ weather: rainy }, { ...outfit, outer: blackRaincoat })).not.toContain(
      'umbrella',
    )
  })

  test('the bag is only for its occasion', () => {
    expect(accessoriesFor({ occasion: 'relax' })).not.toContain('bag')
  })
})

describe('an accessory suits the outfit', () => {
  const cold = { ...cloudy, coldest: 7 }
  const checkedChinos: Item = { ...beigeChinos, pattern: 'checks' }

  test('with one strong pattern at most', () => {
    const choice = [
      clothes('checked scarf', { type: 'scarf', warmth: 'medium', pattern: 'checks' }),
    ]

    expect(accessoriesFor({ items: choice, weather: cold })).toEqual(['checked scarf'])
    expect(
      accessoriesFor({ items: choice, weather: cold }, { ...outfit, bottom: checkedChinos }),
    ).toEqual([])
  })

  test('in formality, unless it keeps the cold out', () => {
    const elegant = { formality: 5 } as const
    const choice = [
      clothes('silk scarf', { ...elegant, type: 'scarf', warmth: 'light' }),
      clothes('dress watch', { ...elegant, type: 'watch' }),
    ]
    const casual = { ...outfit, base: whiteTShirt }

    expect(accessoriesFor({ items: choice, weather: cold })).toEqual(['silk scarf', 'dress watch'])
    expect(accessoriesFor({ items: choice, weather: cold }, casual)).toEqual(['silk scarf'])
  })

  test('the better, the closer it is in formality', () => {
    const choice = [
      clothes('dress watch', { type: 'watch', formality: 5 }),
      clothes('plain watch', { type: 'watch', formality: 4 }),
    ]

    expect(accessoriesFor({ items: choice })).toEqual(['plain watch'])
  })

  test('as its only accent, and not as one of many', () => {
    const oliveScarf = clothes('olive scarf', {
      type: 'scarf',
      primaryColor: 'olive',
      warmth: 'medium',
    })
    const choice = [scarf, oliveScarf]
    const neutral: Outfit = { ...outfit, base: { ...lightBlueShirt, primaryColor: 'white' } }
    const colorful = { ...outfit, middle: burgundySweater }

    expect(accessoriesFor({ items: choice, weather: cold }, neutral)).toEqual(['olive scarf'])
    expect(accessoriesFor({ items: choice, weather: cold }, colorful)).toEqual(['scarf'])
  })
})

test('what the owner decided is stronger than the weather', () => {
  const choices = { scarf: 'wear', bag: 'without' } as const

  expect(accessoriesFor({ choices })).toEqual(['scarf', 'brown belt', 'brown watch'])
})

describe('a locked accessory stays', () => {
  test('when the day does not ask for it', () => {
    expect(accessoriesFor({ locked: idsOf(steelWatch, gloves) })).toEqual([
      'gloves',
      'brown belt',
      'steel watch',
      'bag',
    ])
  })

  const dressWatch = clothes('dress watch', { type: 'watch', formality: 5, occasions: ['date'] })

  test.each([
    { locked: dressWatch, because: 'it is too elegant, and for another occasion' },
    { locked: cap, because: 'it does not keep the cold out' },
    { locked: blackBelt, because: 'the boots are brown' },
  ])('$locked.name, although $because', ({ locked }) => {
    const changes = { items: [...items, dressWatch], weather: { ...cloudy, coldest: 1 } }
    const casual = { ...outfit, base: whiteTShirt }

    expect(accessoriesFor(changes, casual)).not.toContain(locked.name)
    expect(accessoriesFor({ ...changes, locked: idsOf(locked) }, casual)).toContain(locked.name)
  })
})
