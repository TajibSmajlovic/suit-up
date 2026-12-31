import { describe, expect, test } from 'vitest'

import type { Color, Item } from './item.ts'
import { feelOf, rateOutfit, type Weather } from './outfit-score.ts'
import { pieceIdsOf, slotOf, type Outfit } from './outfit.ts'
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
import { wearByItem, type WearByItem } from './worn.ts'

const dry: Weather = { coldest: 4, warmest: 8, sky: 'cloudy' }
const rainy: Weather = { ...dry, wet: { kind: 'rain', from: 8, to: 18 } }
const mild: Weather = { coldest: 14, warmest: 14, sky: 'cloudy' }

/** As good as it gets for work, dry or in the rain. */
const example = {
  base: lightBlueShirt,
  middle: burgundySweater,
  outer: blackRaincoat,
  bottom: beigeChinos,
  footwear: brownBoots,
} satisfies Outfit

type Changes = Partial<Outfit>
type Circumstances = {
  weather?: Weather
  occasion?: Item['occasions'][number]
  wear?: WearByItem
}

/** The example with other pieces. */
const verdictOn = (
  changes: Changes,
  { weather = dry, occasion = 'work', wear }: Circumstances = {},
) => rateOutfit({ ...example, ...changes }, { weather, occasion }, wear)

/**
 * For comparing two outfits. How many points a rule takes is a proposal, so no test expects a number of points, except
 * for the ends of the scale: 0 and 100.
 */
function pointsOf(changes: Changes, circumstances?: Circumstances): number {
  const verdict = verdictOn(changes, circumstances)
  if (typeof verdict !== 'number') throw new Error(`The outfit is out of the question: ${verdict}.`)

  return verdict
}

const inColor = (item: Item, primaryColor: Color): Item => ({ ...item, primaryColor })
const withPattern = (item: Item, pattern: Item['pattern']): Item => ({ ...item, pattern })
const withFormality = (item: Item, formality: Item['formality']): Item => ({ ...item, formality })

const shirt = (color: Color) => inColor(lightBlueShirt, color)
const sweater = (color: Color) => inColor(navySweater, color)
const chinos = (color: Color) => inColor(beigeChinos, color)
const boots = (color: Color) => inColor(brownBoots, color)
const sneakers = (primaryColor: Color, warmth: string) =>
  clothes('sneakers', { type: 'sneakers', primaryColor, warmth, waterproofing: 'full' })

const blueJeans = clothes('blue jeans', {
  type: 'jeans',
  material: 'denim',
  primaryColor: 'blue',
  warmth: 'light',
})
const blackJeans = inColor(blueJeans, 'black')
const denimShirt = clothes('denim shirt', {
  type: 'shirt',
  material: 'denim',
  primaryColor: 'light-blue',
  warmth: 'medium',
})
const grayBlazer = clothes('gray blazer', {
  type: 'blazer',
  primaryColor: 'gray',
  warmth: 'medium',
})
const turtleneck = (warmth: string) =>
  clothes('turtleneck', { type: 'turtleneck', primaryColor: 'burgundy', warmth })

describe('the examples of the product document', () => {
  test('a shirt, a sweater and a raincoat in the rain are as good as it gets', () => {
    expect(pointsOf({}, { weather: rainy })).toBeCloseTo(100)
  })

  test('without a middle layer it is rather cold', () => {
    const thinner = { ...example, middle: undefined, bottom: grayTrousers, footwear: blackShoes }

    expect(feelOf(thinner, rainy)).toBe('cold')
    expect(pointsOf(thinner, { weather: rainy })).toBeLessThan(pointsOf({}, { weather: rainy }))
  })

  test('elegant shoes do not go with a t-shirt and jeans', () => {
    const outfit = {
      base: whiteTShirt,
      middle: navySweater,
      outer: oliveJacket,
      bottom: darkJeans,
      footwear: blackShoes,
    }

    expect(verdictOn(outfit)).toBe('clash')
  })
})

type Comparison = { what: string; good: Changes; other: Changes; weather?: Weather }

/** Black boots and gray chinos, so the outfit has no warm color. */
const cool = { bottom: chinos('gray'), footwear: boots('black') }
const cooler: Weather = { coldest: 11, warmest: 12, sky: 'cloudy' }

test.each<Comparison>([
  {
    what: 'a second bright color',
    good: { base: shirt('white'), middle: sweater('red') },
    other: { base: shirt('yellow'), middle: sweater('red') },
  },
  {
    what: 'a third color that is not neutral',
    good: {},
    other: { outer: inColor(blackRaincoat, 'olive') },
  },
  {
    what: 'a second pattern',
    good: { base: withPattern(lightBlueShirt, 'stripes') },
    other: {
      base: withPattern(lightBlueShirt, 'stripes'),
      bottom: withPattern(beigeChinos, 'stripes'),
    },
  },
  {
    what: 'an outfit in neutral colors only',
    good: { base: shirt('white') },
    other: { base: shirt('white'), middle: inColor(burgundySweater, 'navy') },
  },
  {
    what: 'a top that looks like the bottom',
    good: {},
    other: { bottom: chinos('dark-gray') },
  },
  {
    what: 'a shirt that looks like the bottom, without a middle layer',
    good: { middle: undefined, bottom: chinos('dark-gray') },
    other: { middle: undefined },
  },
  {
    what: 'denim on denim',
    good: { bottom: blueJeans },
    other: { base: denimShirt, bottom: blueJeans },
  },
  {
    what: 'a piece that is almost too casual for the rest',
    good: {},
    other: { footwear: withFormality(brownBoots, 2) },
  },
  {
    what: 'a dark collar under a dark sweater',
    good: { base: shirt('white'), middle: sweater('navy') },
    other: { base: shirt('navy'), middle: sweater('navy') },
  },
  {
    what: 'a collar that is not light under a white sweater',
    good: { base: shirt('gray'), middle: sweater('white') },
    other: { base: shirt('taupe'), middle: sweater('white') },
  },
  {
    what: 'one warm color alone',
    good: { ...cool, base: shirt('white') },
    other: { ...cool, base: shirt('beige') },
  },
  {
    what: 'one warm color alone with black jeans',
    good: { ...cool, base: shirt('white'), bottom: blackJeans },
    other: { ...cool, base: shirt('beige'), bottom: blackJeans },
  },
  {
    what: 'black boots with trousers in a warm color',
    good: { footwear: boots('navy') },
    other: { footwear: boots('black') },
  },
  {
    what: 'brown boots with black trousers',
    good: { bottom: chinos('black'), footwear: boots('navy') },
    other: { bottom: chinos('black'), footwear: boots('brown') },
  },
  {
    what: 'text under a blazer',
    good: { base: denimShirt, middle: grayBlazer },
    other: { base: { ...denimShirt, hasGraphic: true }, middle: grayBlazer },
  },
  {
    what: 'a navy shirt that disappears under a black blazer despite a light coat',
    good: {
      base: shirt('white'),
      middle: inColor(grayBlazer, 'black'),
      outer: inColor(blackRaincoat, 'gray'),
    },
    other: {
      base: shirt('navy'),
      middle: inColor(grayBlazer, 'black'),
      outer: inColor(blackRaincoat, 'gray'),
    },
  },
  {
    what: 'a white collar blending into a white sweater',
    good: { base: shirt('gray'), middle: sweater('white') },
    other: { base: shirt('white'), middle: sweater('white') },
  },
  {
    what: 'a dark roll neck under a blazer of the same color',
    good: { base: inColor(turtleneck('light'), 'gray'), middle: inColor(grayBlazer, 'burgundy') },
    other: { base: turtleneck('light'), middle: inColor(grayBlazer, 'burgundy') },
  },
  {
    what: 'a turtleneck under a sweater',
    good: { base: shirt('burgundy'), middle: sweater('gray'), outer: undefined },
    other: { base: turtleneck('medium'), middle: sweater('gray'), outer: undefined },
    weather: cooler,
  },
  {
    what: 'a warm turtleneck under a blazer',
    good: { base: turtleneck('medium'), middle: grayBlazer, outer: undefined },
    other: { base: turtleneck('warm'), middle: grayBlazer, outer: undefined },
    weather: cooler,
  },
  {
    what: 'thin sneakers just under 5°',
    good: { footwear: sneakers('white', 'medium') },
    other: { footwear: sneakers('white', 'light') },
    weather: { ...dry, coldest: 4.9 },
  },
])('$what costs points', ({ good, other, weather = dry }) => {
  expect(pointsOf(other, { weather })).toBeLessThan(pointsOf(good, { weather }))
})

test.each<Comparison>([
  {
    what: 'a fine pattern with checked trousers',
    good: { bottom: withPattern(beigeChinos, 'checks') },
    other: {
      base: withPattern(lightBlueShirt, 'fine'),
      bottom: withPattern(beigeChinos, 'checks'),
    },
  },
  { what: 'denim in blue, as if it had no color,', good: {}, other: { bottom: blueJeans } },
  {
    what: 'a dark collar under a sweater that is darker still',
    good: { base: shirt('white'), middle: sweater('brown') },
    other: { base: shirt('taupe'), middle: sweater('brown') },
  },
  {
    what: 'a dark collar under a blazer',
    good: { base: shirt('white'), middle: grayBlazer },
    other: { base: shirt('black'), middle: grayBlazer },
  },
  {
    what: 'a warm color that the footwear picks up',
    good: { ...cool, base: shirt('white') },
    other: { ...cool, base: shirt('beige'), footwear: boots('brown') },
  },
  {
    what: 'a warm color that the outer layer picks up',
    good: { ...cool, base: shirt('white') },
    other: { ...cool, base: shirt('beige'), outer: inColor(blackRaincoat, 'brown') },
  },
  {
    what: 'a warm color in the footwear alone',
    good: { ...cool, base: shirt('white') },
    other: { ...cool, base: shirt('white'), footwear: boots('brown') },
  },
  {
    what: 'a warm color in the outer layer alone',
    good: { ...cool, base: shirt('white') },
    other: { ...cool, base: shirt('white'), outer: inColor(blackRaincoat, 'brown') },
  },
  {
    what: 'a warm color with blue jeans',
    good: { ...cool, base: shirt('white'), bottom: blueJeans },
    other: { ...cool, base: shirt('beige'), bottom: blueJeans },
  },
  {
    what: 'a warm color with sneakers and no middle layer',
    good: {
      ...cool,
      base: shirt('white'),
      middle: undefined,
      footwear: sneakers('black', 'medium'),
    },
    other: {
      ...cool,
      base: shirt('beige'),
      middle: undefined,
      footwear: sneakers('black', 'medium'),
    },
    weather: { ...dry, coldest: 12, warmest: 14 },
  },
  {
    what: 'black sneakers with trousers in a warm color',
    good: { footwear: sneakers('white', 'warm') },
    other: { footwear: sneakers('black', 'warm') },
  },
  {
    what: 'a turtleneck under a blazer',
    good: { base: turtleneck('medium'), middle: undefined },
    other: { base: turtleneck('medium'), middle: grayBlazer, outer: undefined },
    weather: cooler,
  },
  {
    what: 'thin sneakers from 5° on',
    good: { footwear: sneakers('white', 'medium') },
    other: { footwear: sneakers('white', 'light') },
    weather: { ...dry, coldest: 5 },
  },
])('$what costs nothing', ({ good, other, weather = dry }) => {
  expect(pointsOf(other, { weather })).toBeCloseTo(pointsOf(good, { weather }))
})

const topOverBottom = (middle: Color, bottom: Color) =>
  pointsOf({ middle: inColor(burgundySweater, middle), bottom: chinos(bottom) })

test('a dark top may look like the bottom more than a lighter one', () => {
  expect(topOverBottom('teal', 'gray')).toBeGreaterThan(topOverBottom('dark-gray', 'brown'))
  expect(topOverBottom('dark-gray', 'brown')).toBeGreaterThan(topOverBottom('teal', 'brown'))
})

test('two strong patterns fight, and one does not', () => {
  const checked = withPattern(beigeChinos, 'checks')

  expect(pointsOf({ bottom: checked })).toBeCloseTo(pointsOf({}))
  expect(verdictOn({ bottom: checked, base: withPattern(lightBlueShirt, 'print') })).toBe('clash')
})

const lostInHeat = (outer: Item | undefined, coldest: number) =>
  pointsOf({ outer }, { weather: { ...dry, coldest, warmest: coldest } }) -
  pointsOf({ outer }, { weather: { ...dry, coldest, warmest: 22 } })

const lostToWater = (outer: Item | undefined, wet: Weather['wet'] & {}) =>
  pointsOf({ outer }, { weather: mild }) - pointsOf({ outer }, { weather: { ...mild, wet } })

const coatWith = (waterproofing: string) => clothes('coat', { ...blackRaincoat, waterproofing })
const bootsWith = (waterproofing: string) => clothes('boots', { ...brownBoots, waterproofing })

describe('the weather', () => {
  test('asks for enough in the coldest hour, and not too much in the warmest', () => {
    expect(verdictOn({ outer: undefined }, { weather: { ...dry, coldest: -15 } })).toBe('too-cold')
    expect(verdictOn({}, { weather: { ...dry, coldest: 20, warmest: 28 } })).toBe('too-warm')
  })

  test('can make a good outfit feel cold or warm', () => {
    const indoors = { ...example, outer: undefined }

    expect(feelOf(example, dry)).toBe('right')
    expect(feelOf(example, { ...dry, coldest: -7 })).toBe('cold')
    expect(feelOf(indoors, { ...dry, coldest: 14, warmest: 24 })).toBe('warm')
  })

  test('costs less in a hot hour without an outer layer, because there is nothing to carry', () => {
    expect(lostInHeat(undefined, 14)).toBeGreaterThan(0)
    expect(lostInHeat(undefined, 14)).toBeLessThan(lostInHeat(blackRaincoat, 8))
  })

  describe.each(['rain', 'snow'] as const)('in %s', (kind) => {
    const wet = { kind, from: 8, to: 18 }

    test.each<{ part: string; wearing: (waterproofing: string) => Changes }>([
      { part: 'outer layer', wearing: (waterproofing) => ({ outer: coatWith(waterproofing) }) },
      { part: 'footwear', wearing: (waterproofing) => ({ footwear: bootsWith(waterproofing) }) },
    ])('the more water the $part keeps out, the better', ({ wearing }) => {
      const [none, partial, full] = ['none', 'partial', 'full'].map((waterproofing) =>
        pointsOf(wearing(waterproofing), { weather: { ...dry, wet } }),
      )

      expect(partial).toBeGreaterThan(Number(none))
      expect(full).toBeGreaterThan(Number(partial))
      expect(pointsOf(wearing('none'))).toBeCloseTo(pointsOf(wearing('full')))
    })

    test('no outer layer is as wet as one that keeps no water out', () => {
      expect(lostToWater(undefined, wet)).toBeGreaterThan(0)
      expect(lostToWater(undefined, wet)).toBeCloseTo(lostToWater(coatWith('none'), wet))
    })
  })
})

function wornDaysAgo(daysAgo: number, ...items: Item[]) {
  const pieces = Object.fromEntries(items.map((item) => [slotOf(item), item.id]))
  return pointsOf({}, { wear: wearByItem([{ pieces, accessories: [], daysAgo }]) })
}

describe('clothes that were worn lately', () => {
  test('cost points until they have rested', () => {
    const all = Object.values(example)

    expect(wornDaysAgo(0, ...all)).toBeLessThan(wornDaysAgo(1, ...all))
    expect(wornDaysAgo(1, ...all)).toBeLessThan(wornDaysAgo(3, ...all))
    expect(wornDaysAgo(3, ...all)).toBeLessThan(wornDaysAgo(30, ...all))
    expect(wornDaysAgo(30, ...all)).toBeCloseTo(pointsOf({}))
  })

  test('rest longer when they are closer to the skin', () => {
    expect(wornDaysAgo(1, lightBlueShirt)).toBeLessThan(wornDaysAgo(1, burgundySweater))
    expect(wornDaysAgo(1, burgundySweater)).toBeLessThan(wornDaysAgo(1, blackRaincoat))
    expect(wornDaysAgo(1, beigeChinos)).toBeLessThan(wornDaysAgo(1, brownBoots))
  })
})

const lostToCasualJacket = (occasion: 'work' | 'date') =>
  pointsOf({}, { occasion }) - pointsOf({ outer: withFormality(blackRaincoat, 2) }, { occasion })

describe('the occasion', () => {
  const relaxed = {
    base: clothes('thick t-shirt', { ...whiteTShirt, warmth: 'medium' }),
    middle: clothes('fleece', {
      type: 'zip-sweatshirt',
      primaryColor: 'gray',
      warmth: 'warm',
      formality: 2,
    }),
    outer: oliveJacket,
  }

  test('prefers a shirt at work and a roll neck for going out under the same blazer', () => {
    const buttonUp = { base: withFormality(shirt('white'), 3), middle: grayBlazer }
    const rollNeck = { base: inColor(turtleneck('light'), 'white'), middle: grayBlazer }

    expect(pointsOf(buttonUp)).toBeGreaterThan(pointsOf(rollNeck))
    expect(pointsOf(rollNeck, { occasion: 'date' })).toBeGreaterThan(
      pointsOf(buttonUp, { occasion: 'date' }),
    )
  })

  test('prefers jeans on a casual day even at the same formality and warmth', () => {
    const jeans = withFormality(darkJeans, 3)
    const trousers = withFormality(inColor(grayTrousers, 'navy'), 3)
    const casual = { occasion: 'relax' } as const

    expect(pointsOf({ bottom: jeans }, casual)).toBeGreaterThan(
      pointsOf({ bottom: trousers }, casual),
    )
  })

  test('a sweatshirt works best for casual wear, then going out, last at work', () => {
    expect(pointsOf(relaxed, { occasion: 'relax' })).toBeGreaterThan(
      pointsOf(relaxed, { occasion: 'date' }),
    )
    expect(pointsOf(relaxed, { occasion: 'date' })).toBeGreaterThan(
      pointsOf(relaxed, { occasion: 'work' }),
    )
  })

  test('prefers dressy clothes at work over casual days', () => {
    const dressy = {
      middle: undefined,
      outer: undefined,
      bottom: grayTrousers,
      footwear: blackShoes,
    }
    const weather = { ...dry, coldest: 18, warmest: 20 }

    expect(pointsOf(dressy, { weather, occasion: 'work' })).toBeGreaterThan(
      pointsOf(dressy, { weather, occasion: 'relax' }),
    )
  })

  test('a casual jacket matters less than casual trousers for going out, and even less at work', () => {
    const evening = { occasion: 'date' } as const
    const casualBottom = { bottom: withFormality(beigeChinos, 2) }
    expect(lostToCasualJacket('date')).toBeGreaterThan(0)
    expect(lostToCasualJacket('date')).toBeLessThan(
      pointsOf({}, evening) - pointsOf(casualBottom, evening),
    )
    expect(lostToCasualJacket('work')).toBeLessThan(lostToCasualJacket('date'))
  })
})

const halfZipOver = (type: Item['type'], occasion: 'work' | 'date' | 'relax') =>
  pointsOf(
    {
      middle: clothes('half-zip', { type: 'half-zip', primaryColor: 'burgundy', warmth: 'warm' }),
      base: clothes(type, { type, primaryColor: 'white', warmth: 'warm' }),
    },
    { occasion },
  )

describe('a half-zip', () => {
  test.each(['work', 'date'] as const)(
    'looks best over a shirt for %s, then a polo',
    (occasion) => {
      expect(halfZipOver('shirt', occasion)).toBeGreaterThan(halfZipOver('polo', occasion))
      expect(halfZipOver('polo', occasion)).toBeGreaterThan(halfZipOver('t-shirt', occasion))
      expect(halfZipOver('polo', occasion)).toBeGreaterThan(halfZipOver('long-sleeve', occasion))
    },
  )

  test('goes over any of them for casual wear', () => {
    expect(halfZipOver('polo', 'relax')).toBeCloseTo(halfZipOver('shirt', 'relax'))
    expect(halfZipOver('t-shirt', 'relax')).toBeCloseTo(halfZipOver('shirt', 'relax'))
  })
})

const outerLayer = (
  changes: Partial<Item> & { fitsOverBlazer?: boolean; type?: 'jacket' | 'coat' },
) =>
  clothes('outer', {
    type: 'jacket',
    primaryColor: 'olive',
    warmth: 'medium',
    waterproofing: 'full',
    formality: 2,
    ...changes,
  })

describe('a blazer', () => {
  const formalBlazer = withFormality(grayBlazer, 4)
  /** Over a t-shirt and under a jacket that are both casual. */
  const casual = {
    base: clothes('thick t-shirt', { ...whiteTShirt, warmth: 'medium' }),
    middle: formalBlazer,
    outer: outerLayer({ fitsOverBlazer: true }),
  } satisfies Changes

  test('goes under a coat, or under a jacket when it is known to fit', () => {
    const coat = pointsOf({ ...casual, outer: outerLayer({ type: 'coat' }) })

    expect(pointsOf(casual)).toBeCloseTo(coat)
    expect(pointsOf({ ...casual, outer: outerLayer({}) })).toBeLessThan(coat)
  })

  test.each(['jacket', 'coat'] as const)(
    'never goes under a %s that is too tight for it',
    (type) => {
      const tight = outerLayer({ type, fitsOverBlazer: false })

      expect(verdictOn({ ...casual, outer: tight })).toBe('clash')
      expect(verdictOn({ ...casual, outer: tight, middle: navySweater })).toBeTypeOf('number')
    },
  )

  test('does not look good under a vest', () => {
    const vest = clothes('vest', { type: 'vest', warmth: 'warm', waterproofing: 'none' })
    const weather = { ...dry, coldest: 8, warmest: 10 }
    const under = (middle: Item) => pointsOf({ middle, outer: vest }, { weather })

    expect(under(inColor(grayBlazer, 'burgundy'))).toBeLessThan(under(sweater('burgundy')))
  })

  test('makes a casual top and jacket one level more formal, and nothing else', () => {
    const best = pointsOf(casual)

    expect(pointsOf({ ...casual, base: withFormality(casual.base, 1) })).toBeLessThan(best)
    expect(
      pointsOf({ ...casual, outer: outerLayer({ fitsOverBlazer: true, formality: 1 }) }),
    ).toBeLessThan(best)
    expect(pointsOf({ ...casual, bottom: withFormality(beigeChinos, 2) })).toBeLessThan(best)
    expect(verdictOn({ ...casual, bottom: withFormality(beigeChinos, 1) })).toBe('clash')
    expect(verdictOn({ ...casual, footwear: withFormality(brownBoots, 1) })).toBe('clash')
    // As formal as the blazer already. One level more would be two above the chinos.
    expect(pointsOf({ ...casual, base: withFormality(casual.base, 4) })).toBeCloseTo(best)
  })

  test('is the only middle layer that does', () => {
    const veryCasual = withFormality(casual.base, 1)

    expect(verdictOn({ ...casual, base: veryCasual })).toBeTypeOf('number')
    expect(
      verdictOn({ ...casual, base: veryCasual, middle: withFormality(sweater('gray'), 4) }),
    ).toBe('clash')
  })
})

test('an outfit never has less than no points, however bad it is', () => {
  const outfit = {
    base: turtleneck('light'),
    middle: withFormality(navySweater, 2),
    outer: clothes('thin jacket', { type: 'jacket', warmth: 'medium', waterproofing: 'none' }),
    bottom: grayTrousers,
    footwear: clothes('suede shoes', { type: 'shoes', warmth: 'light', waterproofing: 'none' }),
  }
  const wear = wearByItem([{ pieces: pieceIdsOf(outfit), accessories: [], daysAgo: 0 }])

  expect(pointsOf(outfit, { weather: { ...rainy, coldest: -4 }, wear })).toBe(0)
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
  const blazer = piece('blazer', 'gray', 'medium', 3)
  const blueSweater = piece('sweater', 'blue', 'medium', 3)
  const blackTrousers = piece('trousers', 'black', 'medium', 3)
  const navyTrousers = piece('trousers', 'navy', 'medium', 3)
  const blackBoots = piece('boots', 'black', 'light', 4)
  const leatherBoots = piece('boots', 'brown', 'medium', 3)
  const whiteSneakers = piece('sneakers', 'white', 'light', 3)

  const good: Outfit[] = [
    {
      outer: coat,
      middle: blazer,
      base: piece('turtleneck', 'gray', 'light', 3),
      bottom: blackTrousers,
      footwear: blackBoots,
    },
    {
      outer: coat,
      middle: blueSweater,
      base: piece('shirt', 'light-blue', 'medium', 4),
      bottom: navyTrousers,
      footwear: leatherBoots,
    },
    {
      outer: piece('jacket', 'navy', 'warm', 2),
      middle: blueSweater,
      base: piece('shirt', 'white', 'medium', 3, { pattern: 'fine' }),
      bottom: navyTrousers,
      footwear: leatherBoots,
    },
  ]

  test.each<{ what: string; outfit: Outfit }>([
    {
      what: 'a dark collar that is lost under a sweater',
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
      outfit: {
        outer: coat,
        middle: blueSweater,
        base: piece('shirt', 'gray', 'medium', 4),
        bottom: navyTrousers,
        footwear: whiteSneakers,
      },
    },
    {
      what: 'text under a blazer, and brown boots with black trousers',
      outfit: {
        outer: coat,
        middle: blazer,
        base: piece('long-sleeve', 'blue', 'medium', 2, { hasGraphic: true }),
        bottom: blackTrousers,
        footwear: leatherBoots,
      },
    },
    {
      what: 'one olive piece alone, and thin sneakers',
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
      outfit: {
        outer: piece('jacket', 'black', 'warm', 2),
        middle: blazer,
        base: piece('shirt', 'black', 'medium', 4),
        bottom: blackTrousers,
        footwear: blackBoots,
      },
    },
  ])('$what is worse than any of the good outfits', ({ outfit }) => {
    const points = pointsOf(outfit, { weather: frost })

    expect(feelOf(outfit, frost)).toBe('right')
    for (const better of good) {
      expect(feelOf(better, frost)).toBe('right')
      expect(points).toBeLessThan(pointsOf(better, { weather: frost }))
    }
  })

  test('a shirt under a half-zip wins for work, also under a casual jacket', () => {
    const under = (base: Item) =>
      pointsOf(
        {
          outer: piece('jacket', 'black', 'warm', 2),
          middle: piece('half-zip', 'navy', 'medium', 3),
          base,
          bottom: piece('trousers', 'gray', 'light', 3),
          footwear: leatherBoots,
        },
        { weather: frost },
      )

    expect(under(lightBlueShirt)).toBeGreaterThan(under(piece('long-sleeve', 'blue', 'medium', 2)))
    expect(under(lightBlueShirt)).toBeGreaterThan(under(piece('polo', 'light-blue', 'medium', 3)))
  })
})

describe('layering in a winter wardrobe', () => {
  const weather = { coldest: -2, warmest: -1, sky: 'cloudy' } as const
  const casual = { weather, occasion: 'relax' } as const
  const jacket = piece('jacket', 'navy', 'warm', 2)
  const zip = piece('zip-sweatshirt', 'gray', 'medium', 2)
  const tee = piece('t-shirt', 'white', 'light', 2)
  const polo = piece('polo', 'white', 'light', 3)
  const plain = { base: tee, middle: zip, outer: jacket, bottom: darkJeans }
  const score = (base: Item, middle = zip) => pointsOf({ ...plain, base, middle }, casual)

  test('a simple tee or long sleeve beats a second collar under a full zip', () => {
    const graphic = { ...tee, hasGraphic: true } as const
    expect(score(tee)).toBeGreaterThan(score(graphic))
    expect(score(graphic)).toBeGreaterThan(score(polo))
    expect(score(piece('long-sleeve', 'white', 'medium', 2))).toBeGreaterThan(score(lightBlueShirt))
    expect(score(tee, zip)).toBeGreaterThan(score(polo, piece('half-zip', 'gray', 'medium', 2)))
  })

  test('a plain zip can dress up, while a sporty one stays casual', () => {
    const fleece = { ...zip, zipStyle: 'sport' } as const
    for (const occasion of ['work', 'date'] as const) {
      const forToday = (middle: Item) => pointsOf({ ...plain, middle }, { weather, occasion })
      expect(forToday(zip)).toBeGreaterThan(forToday(fleece))
      expect(forToday({ ...zip, hasGraphic: true })).toBe(forToday(fleece))
      expect(forToday({ ...zip, name: 'Fleece hoodie' })).toBe(forToday(zip))
    }
  })

  test('a neat zip and tee with tailored trousers and boots can carry a dressier coat', () => {
    const coat = piece('coat', 'navy', 'warm', 4)
    const tailored = {
      ...plain,
      bottom: piece('trousers', 'olive', 'medium', 3),
      footwear: brownBoots,
    }
    for (const occasion of ['work', 'date'] as const) {
      const today = { weather, occasion }
      expect(pointsOf({ ...tailored, outer: coat }, today)).toBeGreaterThan(
        pointsOf(tailored, today),
      )
      expect(verdictOn({ ...tailored, footwear: blackShoes }, today)).toBe('clash')
    }
  })

  test('a V-neck frames a collar, while a button neck leaves room for a tee', () => {
    const v = { ...navySweater, neckline: 'v-neck' } as const
    const buttons = { ...navySweater, neckline: 'buttoned' } as const
    expect(score(lightBlueShirt, v)).toBeGreaterThan(score(lightBlueShirt, buttons))
    expect(score(tee, buttons)).toBeGreaterThan(score(tee, v))
    expect(score(tee, buttons)).toBeGreaterThan(score(polo, buttons))
  })

  test('thickness and room matter independently of insulation', () => {
    const chunky = { ...navySweater, bulk: 'bulky' } as const
    const close = { ...jacket, layerRoom: 'slim' } as const
    const room = { ...jacket, layerRoom: 'roomy' } as const
    expect(pointsOf({ ...plain, middle: chunky, outer: room }, casual)).toBeGreaterThan(
      pointsOf({ ...plain, middle: chunky, outer: close }, casual),
    )
    const underBlazer = (base: Item) =>
      pointsOf({ base, middle: grayBlazer, outer: jacket }, { weather, occasion: 'date' })
    expect(underBlazer(turtleneck('medium'))).toBeGreaterThan(
      underBlazer(withFormality(turtleneck('medium'), 2)),
    )
  })

  test('a thick jacket cannot make thin trousers and shoes as suitable in frost', () => {
    const warm = { ...example, outer: jacket, bottom: chinos('gray'), middle: burgundySweater }
    const trousers = { ...warm, bottom: piece('trousers', 'gray', 'medium', 3) }
    expect(pointsOf(trousers, casual)).toBeGreaterThan(pointsOf(warm, casual))
    expect(pointsOf(trousers, casual)).toBeGreaterThan(
      pointsOf(
        {
          ...trousers,
          footwear: clothes('thin shoes', {
            type: 'shoes',
            warmth: 'light',
            waterproofing: 'full',
            primaryColor: 'brown',
          }),
        },
        casual,
      ),
    )
  })

  test('dark plain jeans dress up with a blazer and leather footwear, without relaxing clashes', () => {
    const office = (bottom: Item) => pointsOf({ middle: grayBlazer, bottom })
    expect(office(darkJeans)).toBeGreaterThan(office(inColor(darkJeans, 'blue')))
    expect(office(darkJeans)).toBeGreaterThan(office(withPattern(darkJeans, 'print')))
    expect(
      verdictOn({ base: whiteTShirt, middle: grayBlazer, bottom: darkJeans, footwear: blackShoes }),
    ).toBe('clash')
  })
})

describe('what shows when the coat comes off', () => {
  test('a muted shirt leaves room for a strong blazer, even within one color family', () => {
    const middle = inColor(grayBlazer, 'burgundy')
    const base = shirt('teal')
    expect(pointsOf({ middle, base: shirt('white') })).toBeGreaterThan(pointsOf({ middle, base }))
    expect(pointsOf({ middle, base: { ...base, colorRole: 'base' } })).toBeGreaterThan(
      pointsOf({ middle, base: { ...base, colorRole: 'accent' } }),
    )
  })

  test('a sporty half-zip favors a plain tee over a shirt on a casual day', () => {
    const middle = piece('half-zip', 'navy', 'medium', 2)
    const under = (base: Item) =>
      pointsOf({ base, middle, bottom: darkJeans, outer: oliveJacket }, { occasion: 'relax' })
    expect(under(piece('t-shirt', 'white', 'medium', 2))).toBeGreaterThan(
      under(piece('shirt', 'white', 'medium', 2)),
    )
  })

  test('a vivid tee matters more in an open jacket than under a closed knit', () => {
    const tee = inColor(whiteTShirt, 'red')
    const contrast = (middle: Item) =>
      pointsOf({ middle, base: { ...tee, colorStrength: 'muted' } }) -
      pointsOf({ middle, base: tee })
    expect(contrast(grayBlazer)).toBeGreaterThan(contrast(navySweater))
  })

  test('a washed pair of jeans is easier to dress up with a soft blazer', () => {
    const bottom = clothes('washed jeans', {
      type: 'jeans',
      primaryColor: 'navy',
      warmth: 'medium',
      formality: 2,
      wash: 'faded',
    })
    const score = (blazerStyle: string) =>
      pointsOf({
        bottom,
        middle: clothes('blazer', {
          type: 'blazer',
          primaryColor: 'gray',
          warmth: 'medium',
          blazerStyle,
        }),
      })
    expect(score('soft')).toBeGreaterThan(score('structured'))
  })

  test('two hoods leave less space around the neck', () => {
    const outer = piece('jacket', 'navy', 'medium', 2)
    const middle = clothes('hoodie', { type: 'sweatshirt', warmth: 'medium', hood: 'hooded' })
    const plain = { outer, middle, base: whiteTShirt }
    expect(pointsOf(plain)).toBeGreaterThan(
      pointsOf({
        ...plain,
        outer: clothes('parka', {
          type: 'jacket',
          primaryColor: 'navy',
          warmth: 'medium',
          formality: 2,
          waterproofing: 'none',
          hood: 'hooded',
        }),
      }),
    )
  })
})
