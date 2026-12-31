import { describe, expect, test } from 'vitest'

import { MAIN_SLOTS } from './item-types.ts'
import { itemIdSchema, type Item } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { differences, pieceIdsOf, piecesOf, type Outfit, type PieceIds } from './outfit.ts'
import type { Situation } from './situation.ts'
import { layerFor, replacementsFor, suggest } from './suggest.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  clothes,
  grayTrousers,
  idsOf,
  lightBlueShirt,
  namesOf,
  navySweater,
  oliveJacket,
  whiteTShirt,
} from './test-clothes.ts'

const dry: Weather = { coldest: 4, warmest: 8, sky: 'cloudy' }
const rain = { wet: { kind: 'rain', from: 8, to: 18 } } as const
const rainy: Weather = { ...dry, ...rain }
const warm: Weather = { coldest: 22, warmest: 26, sky: 'sunny' }

const wardrobe = [
  lightBlueShirt,
  whiteTShirt,
  burgundySweater,
  navySweater,
  beigeChinos,
  grayTrousers,
  brownBoots,
  blackShoes,
  blackRaincoat,
  oliveJacket,
]

const at = (changes: Partial<Situation> = {}): Situation => ({
  items: wardrobe,
  occasion: 'work',
  weather: dry,
  worn: [],
  seenTops: [],
  choices: {},
  locked: [],
  ...changes,
})

function outfitFor(changes?: Partial<Situation>, shown: PieceIds[] = [], random = 0): Outfit {
  const answer = suggest(at(changes), shown, random)
  if (answer.kind !== 'outfit') throw new Error(`There is no outfit: ${answer.kind}.`)

  return answer.outfit
}

/** 50 outfits, for random numbers from one end to the other. */
function outfitsFor(changes?: Partial<Situation>): Outfit[] {
  return Array.from({ length: 50 }, (_, index) => outfitFor(changes, [], index / 49))
}

/** Every piece of those outfits. */
function suggestedNames(changes?: Partial<Situation>): string[] {
  return outfitsFor(changes).flatMap((outfit) => namesOf(piecesOf(outfit)))
}

test('only clean clothes for the occasion come out', () => {
  const party = clothes('party shirt', { type: 'shirt', warmth: 'medium', occasions: ['date'] })
  const dirty = clothes('dirty shirt', { type: 'shirt', warmth: 'medium', status: 'laundry' })
  const items = [...wardrobe, party, dirty]

  expect(suggestedNames({ items })).not.toContain('dirty shirt')
  expect(suggestedNames({ items })).not.toContain('party shirt')
  expect(suggestedNames({ items, occasion: 'date' })).toContain('party shirt')
})

const outersAt = (coldest: number) =>
  new Set(
    outfitsFor({ weather: { ...rainy, coldest, warmest: 20 } }).map(({ outer }) => outer?.name),
  )

describe('in the rain', () => {
  const suede = clothes('suede shoes', {
    type: 'shoes',
    primaryColor: 'brown',
    warmth: 'medium',
    waterproofing: 'none',
  })

  test('something goes over the rest, until an umbrella is enough from 18° on', () => {
    expect(outersAt(17.9)).toEqual(new Set(['black raincoat', 'olive jacket']))
    expect(outersAt(18)).toEqual(new Set(['black raincoat', 'olive jacket', undefined]))
  })

  test('footwear keeps some water out', () => {
    const items = [...wardrobe, suede]

    expect(suggestedNames({ items, weather: rainy })).not.toContain('suede shoes')
    expect(suggestedNames({ items })).toContain('suede shoes')
  })

  const coat = clothes('warm coat', { type: 'coat', warmth: 'warm', waterproofing: 'none' })
  const vest = clothes('vest', { type: 'vest', warmth: 'medium', waterproofing: 'full' })
  const under = [lightBlueShirt, navySweater, beigeChinos, brownBoots]
  const snow: Weather = {
    coldest: -8,
    warmest: -3,
    sky: 'cloudy',
    wet: { kind: 'snow', from: 8, to: 18 },
  }

  test('a warm coat that gets wet comes only when nothing else passes', () => {
    const lightRainJacket = clothes('light rain jacket', {
      type: 'jacket',
      warmth: 'light',
      waterproofing: 'full',
    })
    const items = [...under, coat, lightRainJacket]
    const inSnow = outfitFor({ items, weather: snow })

    expect(inSnow.outer?.name).toBe('warm coat')
    expect(layerFor('outer', inSnow, at({ items, weather: snow }))?.name).toBe('warm coat')
    expect(suggestedNames({ items, weather: rainy })).not.toContain('warm coat')
  })

  test('a vest waits for a dry day when there is a jacket or a coat', () => {
    expect(
      suggestedNames({ items: [...under, vest, blackRaincoat], weather: rainy }),
    ).not.toContain('vest')
    expect(suggestedNames({ items: [...under, vest, coat], weather: rainy })).not.toContain('vest')
    expect(outfitFor({ items: [...under, vest], weather: rainy }).outer?.name).toBe('vest')
  })

  test('wet shoes are better than no shoes', () => {
    const items = [lightBlueShirt, burgundySweater, beigeChinos, blackRaincoat, suede]

    expect(outfitFor({ items, weather: rainy }).footwear.name).toBe('suede shoes')
  })
})

/** Middle layers drawn when a layer is required and only these are available. */
const middlesFrom = (...middles: Item[]) =>
  outfitsFor({
    items: [lightBlueShirt, beigeChinos, brownBoots, blackRaincoat, ...middles],
    choices: { middle: 'wear' },
  }).map(({ middle }) => middle)

describe('text or a picture on the front', () => {
  const printed = clothes('printed shirt', {
    type: 'shirt',
    primaryColor: 'light-blue',
    warmth: 'medium',
    hasGraphic: true,
  })
  const items = [printed, ...wardrobe]

  test('stays at home for work, and only then', () => {
    expect(suggestedNames({ items })).not.toContain('printed shirt')
    expect(suggestedNames({ items, occasion: 'date' })).toContain('printed shirt')
  })

  test('comes to work when locked or when there is no alternative', () => {
    const [, , , ...others] = items

    expect(outfitFor({ items: [printed, ...others] }).base).toBe(printed)
    expect(outfitFor({ items, locked: idsOf(printed) }).base).toBe(printed)
  })

  test('avoids a printed sweater when a middle layer is required', () => {
    const printedSweater: Item = { ...burgundySweater, hasGraphic: true }

    expect(new Set(middlesFrom(printedSweater, navySweater))).toEqual(new Set([navySweater]))
    expect(new Set(middlesFrom(printedSweater))).toEqual(new Set([printedSweater]))
  })

  test('is better in the heat than a plain turtleneck', () => {
    const turtleneck = clothes('turtleneck', { type: 'turtleneck', warmth: 'light' })

    expect(basesAt(from15UpTo(20), [printed, turtleneck])).toEqual(new Set(['printed shirt']))
  })
})

test('shorts wait for warm weather, and boots for cold', () => {
  const shorts = clothes('shorts', { type: 'shorts', primaryColor: 'beige', warmth: 'light' })
  const sneakers = clothes('sneakers', { type: 'sneakers', warmth: 'light', waterproofing: 'none' })
  const items = [...wardrobe, shorts, sneakers]

  expect(suggestedNames({ items, weather: warm })).toContain('shorts')
  expect(suggestedNames({ items, weather: warm })).not.toContain('brown boots')
  expect(suggestedNames({ items })).not.toContain('shorts')
  expect(suggestedNames({ items })).toContain('brown boots')
})

const upTo19From = (coldest: number): Weather => ({ coldest, warmest: 19, sky: 'cloudy' })

const basesAt = (weather: Weather, bases: Item[]) =>
  new Set(
    outfitsFor({ items: [...bases, beigeChinos, brownBoots], weather }).map(
      ({ base }) => base.name,
    ),
  )

const from15UpTo = (warmest: number): Weather => ({ coldest: 15, warmest, sky: 'cloudy' })

describe('on a warm day', () => {
  const lightSweater = clothes('light sweater', {
    type: 'sweater',
    primaryColor: 'burgundy',
    warmth: 'light',
  })
  const thinJacket = clothes('thin jacket', {
    type: 'jacket',
    warmth: 'light',
    waterproofing: 'none',
  })
  const items = [whiteTShirt, lightSweater, thinJacket, beigeChinos, brownBoots]

  test('nothing goes over the base from 18° on', () => {
    expect(suggestedNames({ items, weather: upTo19From(17.9) })).toEqual(
      expect.arrayContaining(['light sweater', 'thin jacket']),
    )
    expect(new Set(suggestedNames({ items, weather: upTo19From(18) }))).toEqual(
      new Set(['white t-shirt', 'beige chinos', 'brown boots']),
    )
  })

  test('unless explicitly requested', () => {
    const weather = upTo19From(18)

    expect(outfitFor({ items, weather, choices: { middle: 'wear' } }).middle).toBe(lightSweater)
    expect(outfitFor({ items, weather, choices: { outer: 'wear' } }).outer).toBe(thinJacket)
    expect(outfitFor({ items, weather, locked: idsOf(lightSweater) }).middle).toBe(lightSweater)
  })

  const turtleneck = clothes('turtleneck', {
    type: 'turtleneck',
    primaryColor: 'burgundy',
    warmth: 'light',
  })
  const longSleeve = clothes('long-sleeve top', {
    type: 'long-sleeve',
    primaryColor: 'burgundy',
    warmth: 'light',
  })
  const flannelShirt = clothes('flannel shirt', {
    type: 'shirt',
    primaryColor: 'burgundy',
    warmth: 'warm',
  })

  test('a turtleneck stays at home when it gets to 20°', () => {
    const bases = [lightBlueShirt, turtleneck]

    expect(basesAt(from15UpTo(19.9), bases)).toContain('turtleneck')
    expect(basesAt(from15UpTo(20), bases)).toEqual(new Set(['light blue shirt']))
    expect(basesAt(from15UpTo(20), [turtleneck])).toEqual(new Set(['turtleneck']))
  })

  test('so do long-sleeve tops and warm ones, from 18° on', () => {
    const bases = [lightBlueShirt, longSleeve, flannelShirt]

    expect(basesAt(upTo19From(17.9), bases)).toEqual(
      new Set(['light blue shirt', 'long-sleeve top', 'flannel shirt']),
    )
    expect(basesAt(upTo19From(18), bases)).toEqual(new Set(['light blue shirt']))
    expect(basesAt(upTo19From(18), [longSleeve, flannelShirt])).toEqual(
      new Set(['long-sleeve top', 'flannel shirt']),
    )
  })
})

test('a top that is worn alone comes out as often as one that goes with many sweaters', () => {
  const sweaters = Array.from({ length: 10 }, (_, index) =>
    clothes(`sweater ${index}`, { type: 'sweater', primaryColor: 'burgundy', warmth: 'light' }),
  )
  const turtleneck = clothes('turtleneck', {
    type: 'turtleneck',
    primaryColor: 'burgundy',
    warmth: 'warm',
  })
  const items = [lightBlueShirt, ...sweaters, turtleneck, beigeChinos, brownBoots]
  const weather: Weather = { coldest: 14, warmest: 16, sky: 'cloudy' }

  const names = suggestedNames({ items, weather })

  expect(names.filter((name) => name === 'turtleneck')).toHaveLength(25)
})

describe('a turtleneck in the cold', () => {
  const turtleneck = clothes('turtleneck', {
    type: 'turtleneck',
    primaryColor: 'burgundy',
    warmth: 'warm',
  })
  const parka = clothes('parka', { type: 'jacket', warmth: 'warm', waterproofing: 'partial' })
  const items = [turtleneck, lightBlueShirt, navySweater, grayTrousers, brownBoots, parka]
  const weather: Weather = { coldest: -5, warmest: 1, sky: 'cloudy' }

  test('is never under a sweater, as long as there is another top', () => {
    const tops = outfitsFor({ items, weather }).map(({ base, middle }) => [base, middle])

    expect(tops).toContainEqual([lightBlueShirt, navySweater])
    expect(tops).not.toContainEqual([turtleneck, navySweater])
  })

  test('goes under a sweater if both are locked or no other top is available', () => {
    const locked = idsOf(turtleneck, navySweater)
    const others = items.filter((item) => item !== lightBlueShirt)

    expect(outfitFor({ items, weather, locked })).toMatchObject({
      base: turtleneck,
      middle: navySweater,
    })
    expect(outfitsFor({ items: others, weather }).map(({ base }) => base)).toContain(turtleneck)
  })
})

describe('manual choices', () => {
  test('stays: a locked item is in every outfit', () => {
    const locked = idsOf(navySweater, blackShoes)
    const first = outfitFor({ locked })
    const second = outfitFor({ locked }, [pieceIdsOf(first)])

    expect([first, second].map(({ middle, footwear }) => [middle?.name, footwear.name])).toEqual([
      ['navy sweater', 'black shoes'],
      ['navy sweater', 'black shoes'],
    ])
    expect(second).not.toEqual(first)
  })

  test('counts for layers, against the weather too', () => {
    expect(outfitFor({ choices: { middle: 'without' } }).middle).toBeUndefined()
    expect(outfitFor({ weather: warm }).outer).toBeUndefined()
    expect(outfitFor({ weather: warm, choices: { outer: 'wear' } }).outer).toBeDefined()
  })

  test('about a belt decides about the shoes', () => {
    const blackBelt = clothes('black belt', { type: 'belt' })
    const changes = { items: [...wardrobe, blackBelt], locked: idsOf(blackBelt) }

    expect(suggestedNames(changes)).toContain('black shoes')
    expect(suggestedNames(changes)).not.toContain('brown boots')
  })
})

describe('a jacket too short for a blazer', () => {
  const shell = {
    type: 'jacket',
    warmth: 'medium',
    waterproofing: 'full',
    formality: 2,
    primaryColor: 'olive',
  } as const
  const short = clothes('short jacket', { ...shell, fitsOverBlazer: false })
  const long = clothes('long jacket', { ...shell, fitsOverBlazer: true })
  const blazer = clothes('blazer', { type: 'blazer', warmth: 'warm', formality: 4 })
  const pieces = { base: lightBlueShirt, bottom: beigeChinos, footwear: brownBoots, middle: blazer }
  const items = [...Object.values(pieces), short, long]
  const choices = { middle: 'wear', outer: 'wear' } as const

  test('even the last draw and the last available jacket respect the fit', () => {
    const locked = idsOf(blazer)
    const first = outfitFor({ items, locked, choices })
    expect(first.outer?.name).toBe('long jacket')
    expect(suggest(at({ items, locked, choices }), [pieceIdsOf(first)], 1)).toEqual({
      kind: 'only-one',
    })
    expect(suggest(at({ items, locked: idsOf(blazer, short), choices }), [], 0)).toEqual({
      kind: 'nothing-fits',
      because: 'clash',
    })
  })

  test('Replace and Wear cannot reintroduce the pair from either side', () => {
    const situation = at({ items, choices })
    expect(namesOf(replacementsFor('outer', { ...pieces, outer: long }, situation))).toEqual([
      'long jacket',
    ])
    const shortOnly = at({ items: items.filter((item) => item !== long), choices })
    expect(layerFor('outer', pieces, shortOnly)).toBeUndefined()
    expect(
      layerFor('middle', { ...pieces, outer: short, middle: undefined }, shortOnly),
    ).toBeUndefined()
  })
})

test('a plain short sleeve and a full zip make the shortlist under either winter layer', () => {
  const zip = clothes('plain zip', {
    type: 'zip-sweatshirt',
    warmth: 'medium',
    formality: 2,
    primaryColor: 'navy',
  })
  const trousers = clothes('chinos', { type: 'trousers', warmth: 'medium', primaryColor: 'olive' })
  const weather = { ...dry, coldest: -2, warmest: -1 }
  for (const type of ['jacket', 'coat'] as const) {
    const outer = clothes(type, {
      type,
      warmth: 'warm',
      waterproofing: 'full',
      formality: type === 'coat' ? 4 : 2,
    })
    const items = [whiteTShirt, lightBlueShirt, zip, burgundySweater, trousers, brownBoots, outer]
    for (const occasion of ['work', 'date', 'relax'] as const) {
      const picks = outfitsFor({ items, weather, occasion })
      expect(picks).toContainEqual({
        base: whiteTShirt,
        middle: zip,
        outer,
        bottom: trousers,
        footwear: brownBoots,
      })
    }
  }
})

describe('the better an outfit is', () => {
  const best = [lightBlueShirt, burgundySweater, beigeChinos, brownBoots, blackRaincoat]

  test('the more often it comes out', () => {
    // A third color, which costs a few points.
    const oliveChinos = clothes('olive chinos', {
      type: 'trousers',
      primaryColor: 'olive',
      warmth: 'light',
    })
    const names = suggestedNames({ items: [oliveChinos, ...best] })
    const timesOf = (name: string) => names.filter((other) => other === name).length

    expect(timesOf('olive chinos')).toBeGreaterThan(0)
    expect(timesOf('beige chinos')).toBeGreaterThan(3 * timesOf('olive chinos'))
  })

  test('and one that is much worse never does', () => {
    const redJacket = clothes('red jacket', {
      type: 'jacket',
      primaryColor: 'red',
      warmth: 'medium',
      waterproofing: 'full',
      formality: 2,
    })
    // The bright shirt and red jacket introduce two competing bright colors.
    const brightShirt = clothes('bright shirt', {
      type: 'shirt',
      warmth: 'medium',
      formality: 4,
      primaryColor: 'blue',
    })
    const items = [brightShirt, burgundySweater, beigeChinos, brownBoots, blackRaincoat, redJacket]

    expect(suggestedNames({ items })).not.toContain('red jacket')
  })
})

describe('when an outfit may feel cold', () => {
  const coat = clothes('warm coat', {
    type: 'coat',
    warmth: 'warm',
    waterproofing: 'full',
    formality: 4,
  })
  const items = [lightBlueShirt, burgundySweater, beigeChinos, brownBoots, blackRaincoat, coat]
  const weather = { ...dry, coldest: 1 }

  test('even the first draw avoids the thin coat when a warm one works', () => {
    expect(new Set(outfitsFor({ items, weather }).map(({ outer }) => outer?.name))).toEqual(
      new Set(['warm coat']),
    )
  })

  test('Again changes just the shirt when a second change would leave the outfit cold', () => {
    const shirt = clothes('spare shirt', {
      type: 'shirt',
      primaryColor: 'white',
      warmth: 'medium',
      formality: 4,
    })
    const frost = { ...weather, coldest: -2, warmest: -1 }
    const first = {
      base: lightBlueShirt,
      bottom: beigeChinos,
      footwear: brownBoots,
      middle: burgundySweater,
      outer: coat,
    }
    const next = outfitFor({ items: [...items, shirt], weather: frost }, [pieceIdsOf(first)])
    expect(next).toEqual({ ...first, base: shirt })
  })

  test('a warm outfit that is far from ideal does not come first', () => {
    const casualTurtleneck = clothes('casual turtleneck', {
      type: 'turtleneck',
      warmth: 'warm',
      formality: 2,
    })
    const thinCoatOnly = items.slice(0, -1)
    const outfits = outfitsFor({ items: [casualTurtleneck, ...thinCoatOnly], weather })

    expect(new Set(outfits.map(({ base }) => base.name))).toEqual(new Set(['light blue shirt']))
  })

  test('still offers the thin coat when it is locked or the only one', () => {
    expect(outfitFor({ items, weather, locked: idsOf(blackRaincoat) }).outer).toBe(blackRaincoat)
    expect(outfitFor({ items: items.slice(0, -1), weather }).outer).toBe(blackRaincoat)
  })
})

describe('Again', () => {
  test.each(MAIN_SLOTS)('prefers another %s to the one that was there a moment ago', (slot) => {
    const outfit = {
      base: lightBlueShirt,
      middle: burgundySweater,
      outer: blackRaincoat,
      bottom: beigeChinos,
      footwear: brownBoots,
    }
    const twin: Item = {
      ...outfit[slot],
      id: itemIdSchema.parse('00000000-0000-4000-a000-999999999999'),
      name: 'twin',
    }
    const changes: Partial<Situation> = {
      items: [...Object.values(outfit), twin],
      choices: { middle: 'wear', outer: 'wear' },
    }
    const timesTwin = (shown: PieceIds[]) =>
      Array.from({ length: 50 }, (_, index) => outfitFor(changes, shown, index / 49)).filter(
        (suggested) => suggested[slot]?.name === 'twin',
      ).length

    expect(timesTwin([])).toBe(25)
    expect(timesTwin([{ [slot]: outfit[slot].id }])).toBeGreaterThan(25)
    expect(timesTwin([{ [slot]: twin.id }])).toBeLessThan(25)
  })

  test('the most recently shown pair of boots is less likely than an equally good pair', () => {
    const spare = clothes('other boots', {
      type: 'boots',
      primaryColor: 'brown',
      warmth: 'medium',
      waterproofing: 'full',
    })
    const items = [lightBlueShirt, beigeChinos, brownBoots, spare]
    const changes = { items, weather: { ...dry, coldest: 16, warmest: 18 } }
    const previous = { base: whiteTShirt.id, bottom: grayTrousers.id, footwear: brownBoots.id }

    expect(outfitFor(changes, [], 0.4).footwear.name).toBe('brown boots')
    expect(outfitFor(changes, [previous], 0.4).footwear.name).toBe('other boots')
    expect(outfitFor(changes, [previous], 0.1).footwear.name).toBe('brown boots')
    const twice = [{ ...previous, middle: navySweater.id }, previous]
    expect(outfitFor(changes, twice, 0.1).footwear.name).toBe('other boots')
    expect(outfitFor({ ...changes, locked: idsOf(brownBoots) }, twice, 0.1).footwear.name).toBe(
      'brown boots',
    )
    expect(outfitFor(changes, [previous, {}, {}, {}], 0.4).footwear.name).toBe('brown boots')
  })

  test('after the only warm outfit, offers the lighter one before starting over', () => {
    const warmCoat = clothes('checked coat', {
      type: 'coat',
      warmth: 'warm',
      pattern: 'checks',
      waterproofing: 'full',
      formality: 4,
    })
    const items = [
      lightBlueShirt,
      burgundySweater,
      beigeChinos,
      brownBoots,
      blackRaincoat,
      warmCoat,
    ]
    const changes = {
      items,
      weather: { ...dry, coldest: 1 },
      choices: { middle: 'wear', outer: 'wear' },
    } satisfies Partial<Situation>
    const first = outfitFor(changes)
    const next = outfitFor(changes, [pieceIdsOf(first)])
    expect(first.outer?.name).toBe('checked coat')
    expect(next.outer?.name).toBe('black raincoat')
  })

  test('shows every outfit once, and then starts over', () => {
    const whiteShirt = clothes('white shirt', {
      type: 'shirt',
      primaryColor: 'white',
      warmth: 'medium',
    })
    const items = [lightBlueShirt, whiteShirt, beigeChinos, grayTrousers, brownBoots, blackShoes]
    const mild: Weather = { coldest: 17, warmest: 19, sky: 'cloudy' }
    const shown: PieceIds[] = []

    const startsOver = Array.from({ length: 9 }, () => {
      const answer = suggest(at({ items, weather: mild }), shown, 0.5)
      if (answer.kind !== 'outfit') throw new Error('Again stopped.')
      shown.push(pieceIdsOf(answer.outfit))

      return answer.startsOver
    })

    expect(startsOver.indexOf(true)).toBe(8)
    expect(new Set(shown.map((ids) => JSON.stringify(ids))).size).toBe(8)
  })

  test('changes two pieces while it can', () => {
    const first = outfitFor()

    expect(differences(outfitFor({}, [pieceIdsOf(first)]), pieceIdsOf(first))).toBeGreaterThan(1)
  })

  test('one good change still beats two poor ones when every option feels warm', () => {
    const first = { base: lightBlueShirt, bottom: grayTrousers, footwear: blackShoes }
    const shirt = clothes('striped shirt', {
      type: 'shirt',
      warmth: 'medium',
      primaryColor: 'blue',
      formality: 4,
      pattern: 'stripes',
    })
    const jeans = clothes('red jeans', {
      type: 'jeans',
      warmth: 'warm',
      primaryColor: 'red',
      formality: 2,
    })
    const shoes = clothes('green sneakers', {
      type: 'sneakers',
      warmth: 'warm',
      primaryColor: 'green',
      formality: 2,
      waterproofing: 'none',
      pattern: 'stripes',
    })
    const next = outfitFor(
      {
        items: [...Object.values(first), shirt, jeans, shoes],
        weather: { ...warm, coldest: 25, warmest: 32 },
      },
      [pieceIdsOf(first)],
    )
    expect(differences(next, pieceIdsOf(first))).toBe(1)
  })

  test('says when there is nothing else', () => {
    const locked = idsOf(lightBlueShirt, navySweater, beigeChinos, brownBoots, blackRaincoat)
    const first = outfitFor({ locked })

    expect(suggest(at({ locked }), [pieceIdsOf(first)], 0)).toEqual({ kind: 'only-one' })
  })
})

const lately = (outfit: Outfit, daysAgo: number) => [
  { pieces: pieceIdsOf(outfit), accessories: [], daysAgo },
]

describe('an outfit from yesterday', () => {
  test('does not come again, and rested clothes come first', () => {
    const first = outfitFor()

    const next = outfitFor({ worn: lately(first, 1) })

    expect(first.base.name).toBe('light blue shirt')
    expect(differences(next, pieceIdsOf(first))).toBeGreaterThan(1)
    expect(outfitFor({ worn: lately(first, 30) })).toEqual(first)
  })

  test('comes again when there is nothing else', () => {
    const items = [lightBlueShirt, navySweater, beigeChinos, brownBoots, blackRaincoat]
    const only = outfitFor({ items, choices: { middle: 'wear', outer: 'wear' } })

    const answer = suggest(
      at({ items, choices: { middle: 'wear', outer: 'wear' }, worn: lately(only, 1) }),
      [],
      0,
    )

    expect(answer).toEqual({ kind: 'outfit', outfit: only, startsOver: false })
  })
})

test('a new round still leaves out what was worn today, while others pass', () => {
  const shirts = ['A', 'B', 'C'].map((name) =>
    clothes(name, { type: 'shirt', warmth: 'medium', primaryColor: 'light-blue' }),
  )
  const outfits = shirts.map((base) => ({ base, bottom: grayTrousers, footwear: blackShoes }))
  const situation = at({
    items: [...shirts, grayTrousers, blackShoes],
    weather: { coldest: 19, warmest: 21, sky: 'cloudy' },
    worn: outfits.slice(0, 1).flatMap((outfit) => lately(outfit, 0)),
  })
  const bases = Array.from({ length: 50 }, (_, index) => {
    const answer = suggest(situation, outfits.map(pieceIdsOf), index / 49)

    return answer.kind === 'outfit' ? answer.outfit.base.name : answer.kind
  })

  expect(new Set(bases)).toEqual(new Set(['B']))
})

describe('without an outfit it says why', () => {
  test.each([
    { items: [lightBlueShirt, burgundySweater], slots: ['bottom', 'footwear'] },
    { items: [], slots: ['base', 'bottom', 'footwear'] },
  ])('nothing clean for $slots', ({ items, slots }) => {
    expect(suggest(at({ items }), [], 0)).toEqual({ kind: 'missing', slots })
  })

  const shirtAndBoots = [lightBlueShirt, beigeChinos, brownBoots]

  test.each<{ because: string; changes: Partial<Situation> }>([
    { because: 'too-cold', changes: { items: shirtAndBoots } },
    {
      because: 'too-warm',
      changes: {
        items: [...shirtAndBoots, burgundySweater],
        weather: { ...dry, coldest: 19, warmest: 32 },
        choices: { middle: 'wear' },
      },
    },
    { because: 'clash', changes: { items: [whiteTShirt, grayTrousers, blackShoes] } },
  ])('it is $because', ({ because, changes }) => {
    expect(suggest(at(changes), [], 0)).toEqual({ kind: 'nothing-fits', because })
  })
})

const used = (pair: Item, daysAgo: number) => ({
  pieces: { footwear: pair.id },
  accessories: [],
  daysAgo,
})

describe('rotation over a month', () => {
  const spare = clothes('spare boots', {
    type: 'boots',
    primaryColor: 'brown',
    warmth: 'medium',
    waterproofing: 'full',
  })
  const items = [lightBlueShirt, beigeChinos, brownBoots, spare]
  const weather = { ...dry, coldest: 16, warmest: 18 }

  test('boots with the same last wear get different chances after a busy month', () => {
    const month = Array.from({ length: 30 }, (_, index) => used(brownBoots, index + 1))
    const worn = [...month, used(spare, 1)]
    const firstPair = outfitsFor({ items, weather, worn }).filter(
      (outfit) => outfit.footwear === brownBoots,
    )
    expect(firstPair.length).toBeGreaterThan(0)
    expect(firstPair.length).toBeLessThan(25)
    expect(outfitFor({ items, weather, worn, locked: idsOf(brownBoots) }, [], 1).footwear).toBe(
      brownBoots,
    )
    const old = month.map(({ daysAgo }) => used(brownBoots, daysAgo + 30))
    expect(
      outfitsFor({ items, weather, worn: old }).filter((outfit) => outfit.footwear === brownBoots),
    ).toHaveLength(25)
  })

  test('30 mornings of confirmed wear let both pairs rest even with the same draw', () => {
    const mornings: Outfit[] = []
    for (let day = 0; day < 30; day++) {
      const worn = mornings.map((outfit, index) => ({
        pieces: pieceIdsOf(outfit),
        accessories: [],
        daysAgo: day - index,
      }))
      mornings.push(outfitFor({ items, weather, worn }, [], 0.4))
    }
    expect(mornings.filter((outfit) => outfit.footwear === brownBoots)).toHaveLength(15)
    expect(mornings.filter((outfit) => outfit.footwear === spare)).toHaveLength(15)
  })
})

describe('for the second outfit of a day', () => {
  test('the top of the first one stays at home, while the rest may come again', () => {
    const seenTops = idsOf(lightBlueShirt, burgundySweater)
    const outfits = outfitsFor({ occasion: 'relax', items: everyday, seenTops })

    expect(outfits.flatMap(topsOf)).not.toContain('light blue shirt')
    expect(outfits.flatMap(topsOf)).not.toContain('burgundy sweater')
    expect(outfits.flatMap(({ bottom }) => bottom.name)).toContain('beige chinos')
  })

  test('it comes again when there is no other, or when nothing else would do', () => {
    const [shirt, , , ...others] = everyday
    if (!shirt) throw new Error('There is no shirt.')
    const onlyShirt = { items: [shirt, ...others], seenTops: idsOf(shirt) }
    expect(outfitFor({ occasion: 'relax', ...onlyShirt }).base.name).toBe('light blue shirt')

    const locked = { items: everyday, seenTops: idsOf(shirt), locked: idsOf(shirt) }
    expect(outfitFor({ occasion: 'relax', ...locked }).base.name).toBe('light blue shirt')
  })

  test('it comes again when only it is warm enough', () => {
    const thin = clothes('thin sweater', { type: 'sweater', warmth: 'light' })
    const thick = clothes('thick sweater', { type: 'sweater', warmth: 'warm' })
    const frost = { coldest: -12, warmest: -8, sky: 'cloudy' } as const
    const items = [lightBlueShirt, thin, thick, beigeChinos, brownBoots, blackRaincoat]

    expect(
      suggest(at({ items: items.filter((item) => item !== thick), weather: frost }), [], 0),
    ).toEqual({
      kind: 'nothing-fits',
      because: 'too-cold',
    })
    expect(outfitFor({ items, weather: frost, seenTops: idsOf(thick) }).middle?.name).toBe(
      'thick sweater',
    )
  })
})

const topsOf = ({ base, middle }: Outfit) => namesOf([base, ...(middle ? [middle] : [])])

const everyday = [
  lightBlueShirt,
  burgundySweater,
  whiteTShirt,
  navySweater,
  beigeChinos,
  grayTrousers,
  brownBoots,
  blackRaincoat,
]

test('a comfortable choice at the hottest hour comes before one that warns about heat', () => {
  const light = clothes('summer shirt', {
    type: 'shirt',
    primaryColor: 'light-blue',
    warmth: 'light',
    formality: 4,
  })
  const items = [lightBlueShirt, light, grayTrousers, blackShoes]
  const today = at({ items, weather: { ...warm, coldest: 25, warmest: 32 } })
  expect(outfitFor(today).base.name).toBe('summer shirt')
  expect(namesOf(replacementsFor('base', outfitFor(today), today))).toEqual([
    'summer shirt',
    'light blue shirt',
  ])
})

test('an excluded pair never comes back through Again, Replace or two locks', () => {
  const items = [lightBlueShirt, beigeChinos, grayTrousers, brownBoots]
  const today = at({
    items,
    weather: { ...warm, coldest: 18 },
    preferences: { favorites: [], excluded: [[lightBlueShirt.id, beigeChinos.id]] },
  })
  const outfit = outfitFor(today)
  expect(outfit.bottom.name).toBe(grayTrousers.name)
  expect(namesOf(replacementsFor('bottom', outfit, today))).toEqual([grayTrousers.name])
  expect(suggest({ ...today, locked: idsOf(beigeChinos, lightBlueShirt) }, [], 0)).toEqual({
    kind: 'nothing-fits',
    because: 'clash',
  })
  expect(suggest(today, [pieceIdsOf(outfit)], 0)).toEqual({ kind: 'only-one' })
})
