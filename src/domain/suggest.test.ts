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
const rainy: Weather = { ...dry, wet: { kind: 'rain', from: 8, to: 18 } }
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
  choices: {},
  locked: [],
  ...changes,
})

function outfitFor(changes?: Partial<Situation>, shown: PieceIds[] = [], random = 0): Outfit {
  const answer = suggest(at(changes), shown, random)
  if (answer.kind !== 'outfit') throw new Error(`There is no outfit: ${answer.kind}.`)

  return answer.outfit
}

/** What can come out, whatever the random number is. */
function possiblePieces(changes?: Partial<Situation>): Set<string> {
  const numbers = Array.from({ length: 50 }, (_, index) => index / 49)

  return new Set(numbers.flatMap((random) => namesOf(piecesOf(outfitFor(changes, [], random)))))
}

test('only clean clothes for the occasion come out', () => {
  const party = clothes('party shirt', { type: 'shirt', warmth: 'medium', occasions: ['date'] })
  const dirty = clothes('dirty shirt', { type: 'shirt', warmth: 'medium', status: 'laundry' })
  const items = [...wardrobe, party, dirty]

  expect(possiblePieces({ items })).not.toContain('dirty shirt')
  expect(possiblePieces({ items })).not.toContain('party shirt')
  expect(possiblePieces({ items, occasion: 'date' })).toContain('party shirt')
})

describe('in the rain', () => {
  const suede = clothes('suede shoes', {
    type: 'shoes',
    primaryColor: 'brown',
    warmth: 'medium',
    waterproofing: 'none',
  })

  test('something goes over the rest, and footwear keeps some water out', () => {
    const items = [...wardrobe, suede]

    expect(outfitFor({ items, weather: rainy }).outer).toBeDefined()
    expect(possiblePieces({ items, weather: rainy })).not.toContain('suede shoes')
    expect(possiblePieces({ items })).toContain('suede shoes')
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

  expect(possiblePieces({ items, weather: warm })).toContain('shorts')
  expect(possiblePieces({ items, weather: warm })).not.toContain('brown boots')
  expect(possiblePieces({ items })).not.toContain('shorts')
  expect(possiblePieces({ items })).toContain('brown boots')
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

    expect(possiblePieces(changes)).toContain('black shoes')
    expect(possiblePieces(changes)).not.toContain('brown boots')
  })
})

describe('Again', () => {
  test('gives something else every time, and starts over at the end', () => {
    const shown: PieceIds[] = []
    const answers: boolean[] = []

    while (!answers.at(-1)) {
      const answer = suggest(at(), shown, 0.5)
      if (answer.kind !== 'outfit') throw new Error('Again stopped.')
      const isRepeated = shown.some((other) => differences(answer.outfit, other) === 0)
      expect(isRepeated).toBe(answer.startsOver)

      shown.push(pieceIdsOf(answer.outfit))
      answers.push(answer.startsOver)
    }

    expect(shown.length).toBeGreaterThan(5)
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
