import { describe, expect, test } from 'vitest'

import type { Weather } from './outfit-score.ts'
import { differences, pieceIdsOf, piecesOf, type Outfit, type PieceIds } from './outfit.ts'
import type { Situation } from './situation.ts'
import { suggest } from './suggest.ts'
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
  choices: {},
  locked: [],
  ...changes,
})

function outfitFor(changes?: Partial<Situation>, shown: PieceIds[] = [], random = 0): Outfit {
  const answer = suggest(at(changes), shown, random)
  if (answer.kind !== 'outfit') throw new Error(`There is no outfit: ${answer.kind}.`)

  return answer.outfit
}

/** Every piece of 50 outfits, for random numbers from one end to the other. */
function suggestedNames(changes?: Partial<Situation>): string[] {
  const numbers = Array.from({ length: 50 }, (_, index) => index / 49)

  return numbers.flatMap((random) => namesOf(piecesOf(outfitFor(changes, [], random))))
}

test('only clean clothes for the occasion come out', () => {
  const party = clothes('party shirt', { type: 'shirt', warmth: 'medium', occasions: ['date'] })
  const dirty = clothes('dirty shirt', { type: 'shirt', warmth: 'medium', status: 'laundry' })
  const items = [...wardrobe, party, dirty]

  expect(suggestedNames({ items })).not.toContain('dirty shirt')
  expect(suggestedNames({ items })).not.toContain('party shirt')
  expect(suggestedNames({ items, occasion: 'date' })).toContain('party shirt')
})

describe('in the rain', () => {
  const suede = clothes('suede shoes', {
    type: 'shoes',
    primaryColor: 'brown',
    warmth: 'medium',
    waterproofing: 'none',
  })

  test('something goes over the rest, also when it is warm', () => {
    expect(outfitFor({ weather: warm }).outer).toBeUndefined()
    expect(outfitFor({ weather: { ...warm, ...rain } }).outer).toBeDefined()
  })

  test('footwear keeps some water out', () => {
    const items = [...wardrobe, suede]

    expect(suggestedNames({ items, weather: rainy })).not.toContain('suede shoes')
    expect(suggestedNames({ items })).toContain('suede shoes')
  })

  test('wet shoes are better than no shoes', () => {
    const items = [lightBlueShirt, burgundySweater, beigeChinos, blackRaincoat, suede]

    expect(outfitFor({ items, weather: rainy }).footwear.name).toBe('suede shoes')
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

describe('what the owner decided', () => {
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

describe('the better an outfit is', () => {
  const best = [lightBlueShirt, burgundySweater, beigeChinos, brownBoots, blackRaincoat]

  test('the more often it comes out', () => {
    // As dark as the sweater, which costs a few points.
    const darkChinos = clothes('dark chinos', {
      type: 'trousers',
      primaryColor: 'navy',
      warmth: 'light',
    })
    const names = suggestedNames({ items: [darkChinos, ...best] })
    const timesOf = (name: string) => names.filter((other) => other === name).length

    expect(timesOf('dark chinos')).toBeGreaterThan(0)
    expect(timesOf('beige chinos')).toBeGreaterThan(3 * timesOf('dark chinos'))
  })

  test('and one that is much worse never does', () => {
    const redJacket = clothes('red jacket', {
      type: 'jacket',
      primaryColor: 'red',
      warmth: 'medium',
      waterproofing: 'full',
      formality: 2,
    })
    const items = [...best, redJacket]

    expect(suggestedNames({ items })).not.toContain('red jacket')
  })
})

describe('Again', () => {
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

  test('says when there is nothing else', () => {
    const locked = idsOf(lightBlueShirt, navySweater, beigeChinos, brownBoots, blackRaincoat)
    const first = outfitFor({ locked })

    expect(suggest(at({ locked }), [pieceIdsOf(first)], 0)).toEqual({ kind: 'only-one' })
  })
})

const lately = (outfit: Outfit, daysAgo: number) => [{ pieces: pieceIdsOf(outfit), daysAgo }]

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
