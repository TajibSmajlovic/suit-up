import { expect, test } from 'vitest'

import { pickOne } from './outfit-draw.ts'
import { pieceIdsOf, type Outfit, type PieceIds } from './outfit.ts'
import { favoriteOf } from './preferences.ts'
import type { Situation } from './situation.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  grayTrousers,
  lightBlueShirt,
  navySweater,
  oliveJacket,
  whiteTShirt,
} from './test-clothes.ts'

const first = {
  base: lightBlueShirt,
  bottom: beigeChinos,
  footwear: brownBoots,
  outer: blackRaincoat,
  middle: burgundySweater,
}
const situation = {
  items: [...Object.values(first), navySweater, oliveJacket, grayTrousers, blackShoes, whiteTShirt],
  locked: [],
}

function draw(
  outfits: Outfit[],
  shown: PieceIds[] = [],
  options: Partial<Pick<Situation, 'preferences' | 'worn'>> = {},
) {
  const rated = outfits.map((outfit) => ({ outfit, points: 95 }))
  return Array.from({ length: 100 }, (_, index) =>
    pickOne({
      rated,
      situation: { ...situation, ...options },
      shown,
      random: (index + 0.5) / 100,
      wear: new Map(),
    }),
  )
}

test('a coat with only one matching pair of shoes gets a chance alongside a versatile coat', () => {
  const alternative = { ...first, footwear: blackShoes, outer: oliveJacket }
  const picks = draw([
    first,
    { ...first, footwear: blackShoes },
    { ...first, bottom: grayTrousers },
    alternative,
  ])
  const withJacket = picks.filter((outfit) => outfit?.outer === oliveJacket)
  expect(withJacket.length).toBeGreaterThan(25)
  expect(withJacket.length).toBeLessThan(50)
  expect(withJacket.every((outfit) => outfit?.footwear === blackShoes)).toBe(true)
})

test('Again remembers the visible layers even when the shirt changed, and the bottom with its shoes', () => {
  const recent = [pieceIdsOf(first), {}, {}, {}]
  const sameTop = { ...first, base: whiteTShirt, footwear: blackShoes }
  const differentTop = { ...sameTop, middle: navySweater }
  const samePair = { ...first, middle: navySweater }
  const differentPair = { ...samePair, footwear: blackShoes }

  for (const [repeat, other] of [
    [sameTop, differentTop],
    [samePair, differentPair],
  ] as const) {
    const timesRepeated = (shown: PieceIds[]) =>
      draw([repeat, other], shown).filter((outfit) => outfit === repeat).length
    expect(timesRepeated(recent)).toBeLessThan(timesRepeated([]))
    expect(timesRepeated([...recent, {}, {}])).toEqual(timesRepeated([]))
  }
})

test('Again recognizes the same indoor look under another jacket and the same outdoor look over another sweater', () => {
  const recent = [pieceIdsOf(first), {}, {}, {}]
  const indoor = { ...first, outer: oliveJacket }
  const outdoor = { ...first, middle: navySweater }
  const changed = { ...outdoor, outer: oliveJacket }
  for (const repeat of [indoor, outdoor]) {
    const picks = draw([repeat, changed], recent)
    expect(picks.filter((outfit) => outfit === repeat).length).toBeLessThan(50)
  }
})

test('a pair with fewer close outfits gets a chance without dominating the draw', () => {
  const rare = { ...first, footwear: blackShoes }
  const picks = draw([
    first,
    { ...first, bottom: grayTrousers },
    { ...first, middle: navySweater },
    rare,
  ])
  const times = picks.filter((outfit) => outfit === rare).length
  expect(times).toBeGreaterThan(25)
  expect(times).toBeLessThan(50)
})

test('a favorite has a better chance than a familiar pair but leaves room for alternatives', () => {
  const other = { ...first, bottom: grayTrousers }
  const choices = [first, other]
  const favorite = favoriteOf(first)
  const wear = (daysAgo: number) => ({ pieces: pieceIdsOf(first), accessories: [], daysAgo })
  const count = (options: Partial<Pick<Situation, 'preferences' | 'worn'>>) =>
    draw(choices, [], options).filter((look) => look === first).length
  const saved = count({ preferences: { favorites: [favorite], excluded: [] } })
  const familiar = count({ worn: [wear(2), wear(12)] })
  const baseline = count({})
  expect(saved).toBeGreaterThan(familiar)
  expect(saved).toBeLessThan(100)
  expect(familiar).toBeGreaterThan(baseline)
  expect(count({ worn: [wear(2), wear(2), { ...wear(1), planned: true }, wear(100)] })).toBe(
    baseline,
  )
})

test('Again recognizes a change from dark to light within a color family', () => {
  const lighter = {
    ...first,
    middle: {
      ...navySweater,
      primaryColor: first.middle.primaryColor,
      lightness: 'light' as const,
    },
  }
  const recent = [pieceIdsOf(first), {}, {}, {}]
  const picks = draw([first, lighter], recent)
  expect(picks.filter((outfit) => outfit === lighter).length).toBeGreaterThan(50)
})

test('Again sees the same colors even across different types of clothes', () => {
  const samePalette = {
    ...first,
    middle: {
      ...navySweater,
      primaryColor: burgundySweater.primaryColor,
      pattern: 'stripes' as const,
    },
    bottom: { ...grayTrousers, primaryColor: beigeChinos.primaryColor },
  }
  const other = { ...samePalette, bottom: grayTrousers }
  const picks = draw([samePalette, other], [pieceIdsOf(first), {}, {}, {}])
  expect(picks.filter((outfit) => outfit === other).length).toBeGreaterThan(50)
})
