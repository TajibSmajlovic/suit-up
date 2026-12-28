import { describe, expect, test } from 'vitest'

import type { Color, Item } from './item.ts'
import { feelOf, rateOutfit, type Weather } from './outfit-score.ts'
import type { Outfit } from './outfit.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  clothes,
  darkJeans,
  grayTrousers,
  lightBlueShirt,
  navySweater,
  oliveJacket,
  whiteTShirt,
} from './test-clothes.ts'

const rainy: Weather = {
  coldest: 4,
  warmest: 8,
  sky: 'cloudy',
  wet: { kind: 'rain', from: 8, to: 18 },
}
const dry: Weather = { coldest: 4, warmest: 8, sky: 'cloudy' }

const example = {
  base: lightBlueShirt,
  middle: burgundySweater,
  outer: blackRaincoat,
  bottom: beigeChinos,
  footwear: brownBoots,
} satisfies Outfit

const pointsOf = (outfit: Outfit, weather = dry) => {
  const verdict = rateOutfit(outfit, weather)

  return typeof verdict === 'number' ? Math.round(verdict) : verdict
}

describe('the examples of the product document', () => {
  test('a shirt, a sweater and a raincoat in the rain are as good as it gets', () => {
    expect(pointsOf(example, rainy)).toBe(100)
  })

  test('without a middle layer it is rather cold', () => {
    const { middle: _middle, ...thinner } = {
      ...example,
      bottom: grayTrousers,
      footwear: blackShoes,
    }

    expect(pointsOf(thinner, rainy)).toBe(63)
  })

  test('elegant shoes do not go with a t-shirt and jeans', () => {
    const outfit = {
      base: whiteTShirt,
      middle: navySweater,
      outer: oliveJacket,
      bottom: darkJeans,
      footwear: blackShoes,
    }

    expect(pointsOf(outfit, rainy)).toBe('clash')
  })
})

const inColor = (item: Item, primaryColor: Color): Item => ({ ...item, primaryColor })
const striped = (item: Item): Item => ({ ...item, pattern: 'stripes' })

test.each<{ mistake: string; good: Partial<Outfit>; worse: Partial<Outfit>; weather?: Weather }>([
  {
    mistake: 'a second bright color',
    good: { base: inColor(lightBlueShirt, 'white'), middle: inColor(navySweater, 'red') },
    worse: { base: inColor(lightBlueShirt, 'yellow'), middle: inColor(navySweater, 'red') },
  },
  {
    mistake: 'a third color that is not neutral',
    good: { outer: blackRaincoat },
    worse: { outer: inColor(blackRaincoat, 'olive') },
  },
  {
    mistake: 'a second pattern',
    good: { base: striped(lightBlueShirt) },
    worse: { base: striped(lightBlueShirt), bottom: striped(beigeChinos) },
  },
  {
    mistake: 'only neutral colors',
    good: { base: inColor(lightBlueShirt, 'white'), middle: burgundySweater },
    worse: { base: inColor(lightBlueShirt, 'white'), middle: inColor(burgundySweater, 'navy') },
  },
  {
    mistake: 'a top that looks like the bottom',
    good: { bottom: beigeChinos },
    worse: { bottom: inColor(beigeChinos, 'dark-gray') },
  },
  {
    mistake: 'a shirt that looks like the bottom, without a middle layer',
    good: { middle: undefined, bottom: inColor(beigeChinos, 'dark-gray') },
    worse: { middle: undefined, bottom: beigeChinos },
  },
  {
    mistake: 'pieces that are almost too far apart in formality',
    good: { footwear: brownBoots },
    worse: { footwear: { ...brownBoots, formality: 2 } },
  },
  {
    mistake: 'an outer layer that lets the rain in',
    good: { outer: blackRaincoat },
    worse: { outer: clothes('coat', { ...blackRaincoat, waterproofing: 'partial' }) },
    weather: rainy,
  },
])('$mistake costs points', ({ good, worse, weather }) => {
  expect(pointsOf({ ...example, ...worse }, weather)).toBeLessThan(
    Number(pointsOf({ ...example, ...good }, weather)),
  )
})

test('it has to be warm enough in the coldest hour, and not hot in the warmest', () => {
  expect(pointsOf(example, { ...dry, coldest: -15 })).toBe('too-cold')
  expect(pointsOf(example, { ...dry, coldest: 20, warmest: 28 })).toBe('too-warm')
})

test('an outfit that is good enough can still feel cold or warm', () => {
  const { outer: _outer, ...indoors } = example

  expect(feelOf(example, dry)).toBe('right')
  expect(feelOf(example, { ...dry, coldest: -7 })).toBe('cold')
  expect(feelOf(indoors, { ...dry, coldest: 14, warmest: 24 })).toBe('warm')
})

const wornDaysAgo = (days: number) =>
  rateOutfit(example, rainy, new Map(Object.values(example).map(({ id }) => [id, days])))

test('clothes that were worn lately cost points until they have rested', () => {
  expect(wornDaysAgo(0)).toBeCloseTo(86.5)
  expect(wornDaysAgo(1)).toBeCloseTo(93.86)
  expect(wornDaysAgo(6)).toBeCloseTo(99.61)
  expect(wornDaysAgo(7)).toBeCloseTo(100)
})

test('two strong patterns fight, and one does not', () => {
  const checked = clothes('checked trousers', {
    type: 'trousers',
    primaryColor: 'beige',
    pattern: 'checks',
    warmth: 'light',
  })
  const printed = clothes('printed shirt', {
    type: 'shirt',
    primaryColor: 'light-blue',
    pattern: 'print',
    warmth: 'medium',
  })

  expect(pointsOf({ ...example, bottom: checked })).toBe(100)
  expect(pointsOf({ ...example, bottom: checked, base: printed })).toBe('clash')
})

test('a half-zip belongs over a shirt', () => {
  const halfZip = clothes('half-zip', {
    type: 'half-zip',
    primaryColor: 'burgundy',
    warmth: 'warm',
  })
  const tShirt = clothes('t-shirt', { type: 't-shirt', primaryColor: 'white', warmth: 'warm' })

  expect(pointsOf({ ...example, middle: halfZip })).toBe(100)
  expect(pointsOf({ ...example, middle: halfZip, base: tShirt })).toBe(95)
})

test('a blazer shows below a jacket, but not below a coat', () => {
  const blazer = clothes('blazer', { type: 'blazer', primaryColor: 'burgundy', warmth: 'warm' })
  const jacket = clothes('jacket', { type: 'jacket', warmth: 'medium', waterproofing: 'full' })

  expect(pointsOf({ ...example, middle: blazer })).toBe(100)
  expect(pointsOf({ ...example, middle: blazer, outer: jacket })).toBe(85)
})

test('in the rain, footwear that lets water in costs points', () => {
  const boots = clothes('old boots', {
    type: 'boots',
    primaryColor: 'brown',
    warmth: 'medium',
    waterproofing: 'partial',
  })

  expect(pointsOf({ ...example, footwear: boots }, rainy)).toBe(95)
  expect(pointsOf({ ...example, footwear: boots }, dry)).toBe(100)
})

test('blue jeans are neutral, and denim on denim is not nice', () => {
  const denim = { material: 'denim', warmth: 'medium' } as const
  const jeans = clothes('blue jeans', { ...denim, type: 'jeans', primaryColor: 'blue' })
  const shirt = clothes('denim shirt', { ...denim, type: 'shirt', primaryColor: 'light-blue' })

  const withSweater = pointsOf({ ...example, bottom: jeans })
  const denimOnly = pointsOf({ ...example, base: shirt, bottom: jeans })

  expect([withSweater, denimOnly]).toEqual([100, 93])
})
