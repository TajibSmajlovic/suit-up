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

    expect(pointsOf(thinner, rainy)).toBe(66)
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

test('without an outer layer to take off, a hot hour costs half as much', () => {
  const { outer: _outer, ...indoors } = example

  expect(rateOutfit(indoors, { ...dry, coldest: 14, warmest: 14 })).toBeCloseTo(100)
  expect(rateOutfit(indoors, { ...dry, coldest: 14, warmest: 22 })).toBeCloseTo(91.355)
})

test.each<{ middle: Color; bottom: Color; points: number }>([
  { middle: 'dark-gray', bottom: 'brown', points: 97.5 },
  { middle: 'teal', bottom: 'brown', points: 92.5 },
  { middle: 'teal', bottom: 'gray', points: 100 },
])('$middle over $bottom makes $points points', ({ middle, bottom, points }) => {
  const outfit = {
    ...example,
    middle: inColor(burgundySweater, middle),
    bottom: inColor(beigeChinos, bottom),
  }

  expect(rateOutfit(outfit, dry)).toBeCloseTo(points)
})

test('a fine pattern looks plain, so it goes with any other', () => {
  const checked: Item = { ...beigeChinos, pattern: 'checks' }
  const fine: Item = { ...lightBlueShirt, pattern: 'fine' }

  expect(rateOutfit({ ...example, bottom: checked, base: fine }, dry)).toBeCloseTo(100)
  expect(
    rateOutfit({ ...example, bottom: checked, base: striped(lightBlueShirt) }, dry),
  ).toBeCloseTo(92.5)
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

test.each([
  { type: 'shirt', points: 100 },
  { type: 'polo', points: 100 },
  { type: 't-shirt', points: 95 },
  { type: 'long-sleeve', points: 95 },
] as const)('a half-zip over a $type makes $points points', ({ type, points }) => {
  const halfZip = clothes('half-zip', {
    type: 'half-zip',
    primaryColor: 'burgundy',
    warmth: 'warm',
  })
  const base = clothes(type, { type, primaryColor: 'white', warmth: 'warm' })

  expect(pointsOf({ ...example, middle: halfZip, base })).toBe(points)
})

const turtleneck = (warmth: string) =>
  clothes('turtleneck', { type: 'turtleneck', primaryColor: 'burgundy', warmth })

describe('a turtleneck', () => {
  const cool: Weather = { coldest: 11, warmest: 12, sky: 'cloudy' }
  const blazer = clothes('blazer', { type: 'blazer', primaryColor: 'gray', warmth: 'medium' })
  const zip = clothes('fleece', { type: 'zip-sweatshirt', primaryColor: 'gray', warmth: 'medium' })

  test.each([
    { over: 'nothing', middle: undefined, warmth: 'medium', points: 100 },
    { over: 'a blazer', middle: blazer, warmth: 'medium', points: 100 },
    { over: 'a blazer', middle: blazer, warmth: 'warm', points: 60 },
    {
      over: 'a sweater',
      middle: { ...navySweater, primaryColor: 'gray' },
      warmth: 'medium',
      points: 60,
    },
    { over: 'a zip sweatshirt', middle: zip, warmth: 'medium', points: 60 },
  ] satisfies { over: string; middle: Item | undefined; warmth: string; points: number }[])(
    'that is $warmth, under $over, makes $points points',
    ({ middle, warmth, points }) => {
      const outfit = {
        ...example,
        base: turtleneck(warmth),
        middle,
        outer: middle ? undefined : blackRaincoat,
      }

      expect(pointsOf(outfit, cool)).toBe(points)
    },
  )

  test('never makes less than nothing, however bad the rest is', () => {
    const casualSweater: Item = { ...navySweater, formality: 2 }
    const outfit = {
      base: turtleneck('light'),
      middle: casualSweater,
      outer: clothes('thin jacket', { type: 'jacket', warmth: 'medium', waterproofing: 'none' }),
      bottom: grayTrousers,
      footwear: clothes('suede shoes', { type: 'shoes', warmth: 'light', waterproofing: 'none' }),
    }
    const wornToday = new Map(Object.values(outfit).map(({ id }) => [id, 0]))

    expect(rateOutfit(outfit, { ...rainy, coldest: -1.7 }, wornToday)).toBe(0)
  })
})

const thickTShirt = clothes('thick t-shirt', { ...whiteTShirt, warmth: 'medium' })
const warmChinos = clothes('warm chinos', {
  type: 'trousers',
  primaryColor: 'beige',
  warmth: 'medium',
})
const warmBlazer = clothes('blazer', {
  type: 'blazer',
  primaryColor: 'gray',
  warmth: 'warm',
  formality: 4,
})
/** At 4 to 9 °C, over a t-shirt and under a jacket that are both casual. */
const underJacket = {
  base: thickTShirt,
  middle: warmBlazer,
  outer: oliveJacket,
  bottom: warmChinos,
  footwear: brownBoots,
} satisfies Outfit

const rateInSpring = (changes: Partial<Outfit>) =>
  rateOutfit({ ...underJacket, ...changes }, { coldest: 4, warmest: 9, sky: 'cloudy' })
const withFormality = (item: Item, formality: Item['formality']): Item => ({ ...item, formality })

test('a t-shirt, a zip sweatshirt and a jacket go together', () => {
  const zip = clothes('fleece', {
    type: 'zip-sweatshirt',
    primaryColor: 'gray',
    warmth: 'warm',
    formality: 2,
  })

  expect(rateInSpring({ middle: zip })).toBeCloseTo(100)
})

describe('a blazer', () => {
  const oliveCoat = clothes('olive coat', {
    type: 'coat',
    primaryColor: 'olive',
    warmth: 'medium',
    formality: 4,
    waterproofing: 'partial',
  })

  test('goes over a t-shirt, under a jacket or a coat', () => {
    expect(rateInSpring({})).toBeCloseTo(100)
    expect(rateInSpring({ outer: oliveCoat })).toBeCloseTo(100)
  })

  test('lifts only what is less formal, by one level, and neither the bottom nor the footwear', () => {
    const halfOfFormality = 87.5

    expect(rateInSpring({ base: withFormality(thickTShirt, 1) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ outer: withFormality(oliveJacket, 1) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ bottom: withFormality(warmChinos, 2) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ footwear: withFormality(brownBoots, 2) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ bottom: withFormality(warmChinos, 1) })).toBe('clash')
    expect(rateInSpring({ footwear: withFormality(brownBoots, 1) })).toBe('clash')
    // As formal as the blazer already. One level more would be two above the chinos.
    expect(rateInSpring({ base: withFormality(thickTShirt, 4) })).toBeCloseTo(100)
    expect(rateInSpring({ outer: withFormality(oliveJacket, 4) })).toBeCloseTo(100)
  })

  test('is the only middle layer that lifts', () => {
    const formalSweater = withFormality({ ...burgundySweater, primaryColor: 'gray' }, 4)

    expect(rateInSpring({ middle: formalSweater })).toBeCloseTo(87.5)
    expect(rateInSpring({ middle: formalSweater, base: withFormality(thickTShirt, 1) })).toBe(
      'clash',
    )
  })

  test('does not go under a vest', () => {
    const vest = clothes('vest', { type: 'vest', warmth: 'warm', waterproofing: 'none' })
    const milder: Weather = { coldest: 8, warmest: 10, sky: 'cloudy' }

    expect(pointsOf({ ...example, middle: burgundySweater, outer: vest }, milder)).toBe(100)
    expect(
      pointsOf(
        { ...example, middle: { ...warmBlazer, primaryColor: 'burgundy' }, outer: vest },
        milder,
      ),
    ).toBe(85)
  })
})

describe.each([
  { falls: 'rain', weather: rainy },
  { falls: 'snow', weather: { ...rainy, wet: { kind: 'snow', from: 8, to: 18 } } },
] satisfies { falls: string; weather: Weather }[])('in $falls', ({ weather }) => {
  test.each([
    { waterproofing: 'full', points: 100 },
    { waterproofing: 'partial', points: 97.5 },
    { waterproofing: 'none', points: 95 },
  ])('$waterproofing waterproofing makes $points points', ({ waterproofing, points }) => {
    const coat = clothes('coat', { ...blackRaincoat, waterproofing })
    const boots = clothes('boots', { ...brownBoots, waterproofing })

    expect(rateOutfit({ ...example, outer: coat }, weather)).toBeCloseTo(points)
    expect(rateOutfit({ ...example, footwear: boots }, weather)).toBeCloseTo(points)
    expect(rateOutfit({ ...example, outer: coat, footwear: boots }, dry)).toBeCloseTo(100)
  })

  test('no outer layer is as wet as one that is not waterproof', () => {
    const { outer: _outer, ...indoors } = example
    const mild = { coldest: 14, warmest: 14 }

    expect(rateOutfit(indoors, { ...dry, ...mild })).toBeCloseTo(100)
    expect(rateOutfit(indoors, { ...weather, ...mild })).toBeCloseTo(95)
  })
})

test('blue jeans are neutral, and denim on denim is not nice', () => {
  const denim = { material: 'denim', warmth: 'medium' } as const
  const jeans = clothes('blue jeans', { ...denim, type: 'jeans', primaryColor: 'blue' })
  const shirt = clothes('denim shirt', { ...denim, type: 'shirt', primaryColor: 'light-blue' })

  const withSweater = pointsOf({ ...example, bottom: jeans })
  const denimOnly = pointsOf({ ...example, base: shirt, bottom: jeans })

  expect([withSweater, denimOnly]).toEqual([100, 93])
})
