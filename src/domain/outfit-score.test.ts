import { describe, expect, test } from 'vitest'

import type { Color, Item } from './item.ts'
import { feelOf, rateOutfit, type LastWorn, type Weather } from './outfit-score.ts'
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

const rateForWork = (outfit: Outfit, weather: Weather, lastWorn?: LastWorn) =>
  rateOutfit(outfit, { weather, occasion: 'work' }, lastWorn)

const pointsOf = (outfit: Outfit, weather = dry) => {
  const verdict = rateForWork(outfit, weather)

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

    expect(pointsOf(thinner, rainy)).toBe(76)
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
  expect(pointsOf({ ...example, outer: undefined }, { ...dry, coldest: -15 })).toBe('too-cold')
  expect(pointsOf(example, { ...dry, coldest: 20, warmest: 28 })).toBe('too-warm')
})

test('an outfit that is good enough can still feel cold or warm', () => {
  const { outer: _outer, ...indoors } = example

  expect(feelOf(example, dry)).toBe('right')
  expect(feelOf(example, { ...dry, coldest: -7 })).toBe('cold')
  expect(feelOf(indoors, { ...dry, coldest: 14, warmest: 24 })).toBe('warm')
})

const wornDaysAgo = (days: number) =>
  rateForWork(example, rainy, new Map(Object.values(example).map(({ id }) => [id, days])))

test('clothes that were worn lately cost points until they have rested', () => {
  expect(wornDaysAgo(0)).toBeCloseTo(86.5)
  expect(wornDaysAgo(1)).toBeCloseTo(93.86)
  expect(wornDaysAgo(6)).toBeCloseTo(99.61)
  expect(wornDaysAgo(7)).toBeCloseTo(100)
})

test('without an outer layer to take off, a hot hour costs half as much', () => {
  const { outer: _outer, ...indoors } = example

  expect(rateForWork(indoors, { ...dry, coldest: 14, warmest: 14 })).toBeCloseTo(100)
  expect(rateForWork(indoors, { ...dry, coldest: 14, warmest: 22 })).toBeCloseTo(91.355)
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

  expect(rateForWork(outfit, dry)).toBeCloseTo(points)
})

test('a fine pattern looks plain, so it goes with any other', () => {
  const checked: Item = { ...beigeChinos, pattern: 'checks' }
  const fine: Item = { ...lightBlueShirt, pattern: 'fine' }

  expect(rateForWork({ ...example, bottom: checked, base: fine }, dry)).toBeCloseTo(100)
  expect(
    rateForWork({ ...example, bottom: checked, base: striped(lightBlueShirt) }, dry),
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
  { type: 'polo', points: 96 },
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
    { over: 'a zip sweatshirt', middle: zip, warmth: 'medium', points: 54 },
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

    expect(rateForWork(outfit, { ...rainy, coldest: -4 }, wornToday)).toBe(0)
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
  rateForWork({ ...underJacket, ...changes }, { coldest: 4, warmest: 9, sky: 'cloudy' })
const withFormality = (item: Item, formality: Item['formality']): Item => ({ ...item, formality })

test('a t-shirt, a zip sweatshirt and a jacket suit Relax better than Work or Date', () => {
  const zip = clothes('fleece', {
    type: 'zip-sweatshirt',
    primaryColor: 'gray',
    warmth: 'warm',
    formality: 2,
  })

  const outfit = { ...underJacket, middle: zip }
  expect(rateOutfit(outfit, { weather: dry, occasion: 'relax' })).toBeCloseTo(100)
  expect(rateOutfit(outfit, { weather: dry, occasion: 'work' })).toBeCloseTo(87.76)
  expect(rateOutfit(outfit, { weather: dry, occasion: 'date' })).toBeCloseTo(92.8)
})

test('a dressy outfit costs points even when all the pieces match one another', () => {
  const dressy = { base: lightBlueShirt, bottom: grayTrousers, footwear: blackShoes }
  const weather = { ...dry, coldest: 18, warmest: 20 }
  expect(rateOutfit(dressy, { weather, occasion: 'work' })).toBeCloseTo(96)
  expect(rateOutfit(dressy, { weather, occasion: 'relax' })).toBeCloseTo(84)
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
    expect(rateInSpring({ outer: oliveCoat })).toBeCloseTo(100)
    // Valid too, only less often.
    expect(rateInSpring({})).toBeCloseTo(92)
  })

  test.each(['jacket', 'coat'] as const)('uses the fit of the individual %s', (type) => {
    const outer = (fitsOverBlazer: boolean) =>
      clothes('outer', {
        type,
        primaryColor: 'olive',
        warmth: 'medium',
        waterproofing: 'full',
        formality: 2,
        fitsOverBlazer,
      })

    expect(rateInSpring({ outer: outer(false) })).toBe('clash')
    expect(rateInSpring({ outer: outer(true) })).toBeCloseTo(100)
    expect(typeof rateInSpring({ outer: outer(false), middle: navySweater })).toBe('number')
  })

  test('a dark roll neck stands out better against a different blazer color', () => {
    const middle = inColor(warmBlazer, 'burgundy')
    const base = turtleneck('light')

    expect(rateInSpring({ middle, base })).toBeLessThan(
      Number(rateInSpring({ middle, base: inColor(base, 'gray') })),
    )
  })

  test('lifts only what is less formal, by one level, and neither the bottom nor the footwear', () => {
    // Under a jacket, a blazer starts from 92.
    const halfOfFormality = 79.5

    expect(rateInSpring({ base: withFormality(thickTShirt, 1) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ outer: withFormality(oliveJacket, 1) })).toBeCloseTo(89.5)
    expect(rateInSpring({ bottom: withFormality(warmChinos, 2) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ footwear: withFormality(brownBoots, 2) })).toBeCloseTo(halfOfFormality)
    expect(rateInSpring({ bottom: withFormality(warmChinos, 1) })).toBe('clash')
    expect(rateInSpring({ footwear: withFormality(brownBoots, 1) })).toBe('clash')
    // As formal as the blazer already. One level more would be two above the chinos.
    expect(rateInSpring({ base: withFormality(thickTShirt, 4) })).toBeCloseTo(92)
    expect(rateInSpring({ outer: withFormality(oliveJacket, 4) })).toBeCloseTo(92)
  })

  test('is the only middle layer that lifts', () => {
    const formalSweater = withFormality({ ...burgundySweater, primaryColor: 'gray' }, 4)

    expect(rateInSpring({ middle: formalSweater })).toBeCloseTo(87.02)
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

    expect(rateForWork({ ...example, outer: coat }, weather)).toBeCloseTo(points)
    expect(rateForWork({ ...example, footwear: boots }, weather)).toBeCloseTo(points)
    expect(rateForWork({ ...example, outer: coat, footwear: boots }, dry)).toBeCloseTo(100)
  })

  test('no outer layer is as wet as one that is not waterproof', () => {
    const { outer: _outer, ...indoors } = example
    const mild = { coldest: 14, warmest: 14 }

    expect(rateForWork(indoors, { ...dry, ...mild })).toBeCloseTo(100)
    expect(rateForWork(indoors, { ...weather, ...mild })).toBeCloseTo(95)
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

const piece = (
  type: Item['type'],
  primaryColor: Color,
  warmth: string,
  formality: number,
  changes: Partial<Item> = {},
) => {
  const hasWaterproofing = ['coat', 'jacket', 'sneakers', 'boots'].includes(type)
  const waterproofing = hasWaterproofing ? { waterproofing: 'partial' } : {}

  return clothes(type, { type, primaryColor, warmth, formality, ...waterproofing, ...changes })
}

describe('in the frost, with clothes as real ones are', () => {
  const frost: Weather = { coldest: -2, warmest: -1, sky: 'cloudy' }
  const coat = piece('coat', 'navy', 'warm', 4)
  const grayBlazer = piece('blazer', 'gray', 'medium', 3)
  const blueSweater = piece('sweater', 'blue', 'medium', 3)
  const blackTrousers = piece('trousers', 'black', 'medium', 3)
  const navyTrousers = piece('trousers', 'navy', 'medium', 3)
  const blackBoots = piece('boots', 'black', 'light', 4)
  const leatherBoots = piece('boots', 'brown', 'medium', 3)
  const whiteSneakers = piece('sneakers', 'white', 'light', 3)

  test('a casual jacket still lets a shirt win under a half-zip for work', () => {
    const over = (base: Item): Outfit => ({
      outer: piece('jacket', 'black', 'warm', 2),
      middle: piece('half-zip', 'navy', 'medium', 3),
      base,
      bottom: piece('trousers', 'gray', 'light', 3),
      footwear: leatherBoots,
    })
    const shirt = over(lightBlueShirt)
    const tee = over(piece('long-sleeve', 'blue', 'medium', 2))
    const polo = over(piece('polo', 'light-blue', 'medium', 3))

    expect(rateForWork(shirt, frost)).toBeCloseTo(97.5)
    expect(rateForWork(shirt, frost)).toBeGreaterThan(Number(rateForWork(tee, frost)))
    expect(rateForWork(shirt, frost)).toBeGreaterThan(Number(rateForWork(polo, frost)))
  })

  test('a polo under a half-zip is as good as a shirt for relaxing, less so for a date', () => {
    const middle = piece('half-zip', 'navy', 'medium', 3)
    const withBase = (type: 'polo' | 'shirt') => ({
      ...example,
      middle,
      base: piece(type, 'light-blue', 'medium', 3),
    })
    const score = (type: 'polo' | 'shirt', occasion: 'date' | 'relax') =>
      rateOutfit(withBase(type), { weather: dry, occasion })

    expect(score('shirt', 'date')).toBeCloseTo(100)
    expect(score('polo', 'date')).toBeCloseTo(96)
    expect(score('polo', 'relax')).toBeCloseTo(Number(score('shirt', 'relax')))
  })

  test.each<{ what: string; points: number; outfit: Outfit }>([
    {
      what: 'a turtleneck under a blazer and a coat',
      points: 97.5,
      outfit: {
        outer: coat,
        middle: grayBlazer,
        base: piece('turtleneck', 'gray', 'light', 3),
        bottom: blackTrousers,
        footwear: blackBoots,
      },
    },
    {
      what: 'a light collar over a sweater',
      points: 100,
      outfit: {
        outer: coat,
        middle: blueSweater,
        base: piece('shirt', 'light-blue', 'medium', 4),
        bottom: navyTrousers,
        footwear: leatherBoots,
      },
    },
    {
      what: 'a dark collar that is lost under it',
      points: 93,
      outfit: {
        outer: coat,
        middle: blueSweater,
        base: piece('shirt', 'navy', 'light', 4),
        bottom: navyTrousers,
        footwear: leatherBoots,
      },
    },
    {
      what: 'thin sneakers',
      points: 86,
      outfit: {
        outer: coat,
        middle: blueSweater,
        base: piece('shirt', 'gray', 'medium', 4),
        bottom: navyTrousers,
        footwear: whiteSneakers,
      },
    },
    {
      what: 'a winter jacket',
      points: 99.52,
      outfit: {
        outer: piece('jacket', 'navy', 'warm', 2),
        middle: blueSweater,
        base: piece('shirt', 'white', 'medium', 3, { pattern: 'fine' }),
        bottom: navyTrousers,
        footwear: leatherBoots,
      },
    },
    {
      what: 'text under a blazer, and brown boots with black trousers',
      points: 70,
      outfit: {
        outer: coat,
        middle: grayBlazer,
        base: piece('long-sleeve', 'blue', 'medium', 2, { hasGraphic: true }),
        bottom: blackTrousers,
        footwear: leatherBoots,
      },
    },
    {
      what: 'one olive piece alone, and thin sneakers',
      points: 74.5,
      outfit: {
        outer: coat,
        middle: piece('half-zip', 'black', 'medium', 3),
        base: piece('shirt', 'olive', 'light', 4),
        bottom: navyTrousers,
        footwear: whiteSneakers,
      },
    },
    {
      what: 'a blazer under a winter jacket',
      points: 89.5,
      outfit: {
        outer: piece('jacket', 'black', 'warm', 2),
        middle: grayBlazer,
        base: piece('shirt', 'black', 'medium', 4),
        bottom: blackTrousers,
        footwear: blackBoots,
      },
    },
  ])('$what makes $points points', ({ outfit, points }) => {
    expect(rateForWork(outfit, frost)).toBeCloseTo(points)
    expect(feelOf(outfit, frost)).toBe('right')
  })
})

/** What the second outfit has less than the first one. */
const lostBetween = (good: Partial<Outfit>, worse: Partial<Outfit>, weather = dry) =>
  Number(rateForWork({ ...example, ...good }, weather)) -
  Number(rateForWork({ ...example, ...worse }, weather))

describe('a collar under a sweater', () => {
  const whiteSweater = inColor(navySweater, 'white')

  test('may be as dark as the sweater only when it is light', () => {
    const [gray, taupe] = [inColor(lightBlueShirt, 'gray'), inColor(lightBlueShirt, 'taupe')]

    // Gray has a lightness of 60 and taupe one of 52. White over both is far from them.
    expect(
      lostBetween({ base: gray, middle: whiteSweater }, { base: taupe, middle: whiteSweater }),
    ).toBeCloseTo(7)
  })

  test('is lost unless the sweater is 12 darker', () => {
    const shirt = inColor(lightBlueShirt, 'taupe')
    const [brown, blue] = [inColor(navySweater, 'brown'), inColor(navySweater, 'dark-gray')]
    const whiteTop = inColor(lightBlueShirt, 'white')

    expect(
      lostBetween({ base: whiteTop, middle: brown }, { base: shirt, middle: brown }),
    ).toBeCloseTo(0)
    expect(
      lostBetween({ base: whiteTop, middle: blue }, { base: shirt, middle: blue }),
    ).toBeCloseTo(0)
    expect(
      lostBetween({ base: shirt, middle: brown }, { base: inColor(shirt, 'brown'), middle: brown }),
    ).toBeCloseTo(7)
  })

  test('does not matter under a blazer or for a t-shirt', () => {
    const blazer = clothes('gray blazer', {
      type: 'blazer',
      primaryColor: 'gray',
      warmth: 'medium',
    })
    const blackShirt = inColor(lightBlueShirt, 'black')
    const thick = { type: 't-shirt', warmth: 'warm', formality: 3 } as const
    const [white, black] = [
      clothes('white t-shirt', { ...thick, primaryColor: 'white' }),
      clothes('black t-shirt', thick),
    ]

    expect(
      lostBetween(
        { base: inColor(blackShirt, 'white'), middle: blazer },
        { base: blackShirt, middle: blazer },
      ),
    ).toBeCloseTo(0)
    expect(lostBetween({ base: white }, { base: black })).toBeCloseTo(0)
  })
})

describe('a warm color', () => {
  const cool = {
    ...example,
    bottom: inColor(beigeChinos, 'gray'),
    footwear: inColor(brownBoots, 'black'),
  }
  const warmBase = inColor(lightBlueShirt, 'beige')
  const whiteBase = inColor(lightBlueShirt, 'white')

  test('looks lost alone, and not when another piece has one', () => {
    expect(lostBetween({ ...cool, base: whiteBase }, { ...cool, base: warmBase })).toBeCloseTo(9)
    expect(
      lostBetween({ ...cool, base: whiteBase }, { ...cool, base: warmBase, footwear: brownBoots }),
    ).toBeCloseTo(0)
    expect(
      lostBetween(
        { ...cool, base: whiteBase },
        { ...cool, base: warmBase, outer: inColor(blackRaincoat, 'brown') },
      ),
    ).toBeCloseTo(0)
  })

  test('may be alone in the outer layer or the footwear', () => {
    expect(
      lostBetween({ ...cool, base: whiteBase }, { ...cool, base: whiteBase, footwear: brownBoots }),
    ).toBeCloseTo(0)
    expect(
      lostBetween(
        { ...cool, base: whiteBase },
        { ...cool, base: whiteBase, outer: inColor(blackRaincoat, 'brown') },
      ),
    ).toBeCloseTo(0)
  })

  test('goes with denim that is not black', () => {
    const jeans = { type: 'jeans', material: 'denim', warmth: 'light' } as const
    const blueJeans = clothes('blue jeans', { ...jeans, primaryColor: 'blue' })
    const blackJeans = clothes('black jeans', { ...jeans, primaryColor: 'black' })

    expect(
      lostBetween(
        { ...cool, base: whiteBase, bottom: blueJeans },
        { ...cool, base: warmBase, bottom: blueJeans },
      ),
    ).toBeCloseTo(0)
    expect(
      lostBetween(
        { ...cool, base: whiteBase, bottom: blackJeans },
        { ...cool, base: warmBase, bottom: blackJeans },
      ),
    ).toBeCloseTo(9)
  })

  test('goes with sneakers when there is no middle layer', () => {
    const mild: Weather = { coldest: 12, warmest: 14, sky: 'cloudy' }
    const sneakers = clothes('sneakers', {
      type: 'sneakers',
      warmth: 'medium',
      waterproofing: 'none',
    })
    const simple = { ...cool, middle: undefined, footwear: sneakers }

    expect(
      lostBetween({ ...simple, base: whiteBase }, { ...simple, base: warmBase }, mild),
    ).toBeCloseTo(0)
    expect(
      lostBetween(
        { ...simple, base: whiteBase, footwear: cool.footwear },
        { ...simple, base: warmBase, footwear: cool.footwear },
        mild,
      ),
    ).toBeCloseTo(9)
  })
})

const sneakers = (primaryColor: Color, warmth: string) =>
  clothes('sneakers', { type: 'sneakers', primaryColor, warmth, waterproofing: 'full' })

test('black footwear does not go with trousers in a warm color, unless it is sneakers', () => {
  expect(
    lostBetween(
      { footwear: inColor(brownBoots, 'navy') },
      { footwear: inColor(brownBoots, 'black') },
    ),
  ).toBeCloseTo(6)
  expect(
    lostBetween({ footwear: sneakers('white', 'warm') }, { footwear: sneakers('black', 'warm') }),
  ).toBeCloseTo(0)
})

const lostAt = (coldest: number) =>
  lostBetween(
    { footwear: sneakers('white', 'medium') },
    { footwear: sneakers('white', 'light') },
    { ...dry, coldest },
  )

test('thin sneakers are for days that do not go under 5°', () => {
  expect(lostAt(4.9)).toBeCloseTo(14)
  expect(lostAt(5)).toBeCloseTo(0)
})
