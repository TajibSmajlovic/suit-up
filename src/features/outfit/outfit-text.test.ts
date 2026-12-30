import { describe, expect, test } from 'vitest'

import { chooseAccessories } from '@/domain/accessories.ts'
import type { Item } from '@/domain/item.ts'
import type { Weather } from '@/domain/outfit-score.ts'
import type { Outfit } from '@/domain/outfit.ts'
import type { Look } from '@/domain/plan.ts'
import type { Situation } from '@/domain/situation.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  clothes,
  idsOf,
  lightBlueShirt,
} from '@/domain/test-clothes.ts'

import { decisionOn, messageAround, noteOn } from './outfit-text.ts'

const scarf = clothes('scarf', { type: 'scarf', warmth: 'medium' })
const dirtyScarf: Item = { ...scarf, status: 'laundry' }

const cold: Weather = { coldest: 4, warmest: 8, sky: 'cloudy' }
const mild: Weather = { coldest: 14, warmest: 18, sky: 'cloudy' }
const rainy: Weather = { ...cold, coldest: 7, warmest: 11, wet: { kind: 'rain', from: 8, to: 18 } }

const warmOutfit: Outfit = {
  base: lightBlueShirt,
  middle: burgundySweater,
  outer: blackRaincoat,
  bottom: beigeChinos,
  footwear: brownBoots,
}

function lookWith(changes: Partial<Situation>, outfit = warmOutfit): Look {
  const situation: Situation = {
    items: [scarf],
    occasion: 'work',
    weather: cold,
    worn: [],
    seenTops: [],
    choices: {},
    locked: [],
    ...changes,
  }

  return { outfit, situation, accessories: chooseAccessories(outfit, situation, []) }
}

describe('the decision about a scarf', () => {
  test.each<{ says: string; changes: Partial<Situation> }>([
    { says: 'It’s cold', changes: {} },
    { says: 'Not cold enough', changes: { weather: mild } },
    { says: 'No clean one fits', changes: { items: [dirtyScarf] } },
    { says: 'Locked', changes: { weather: mild, locked: idsOf(scarf) } },
    { says: 'Your choice', changes: { weather: mild, choices: { scarf: 'wear' } } },
    {
      says: 'No clean one fits',
      changes: { weather: mild, choices: { scarf: 'wear' }, items: [dirtyScarf] },
    },
    { says: 'Your choice', changes: { choices: { scarf: 'without' } } },
  ])('is "$says"', ({ says, changes }) => {
    expect(decisionOn('scarf', lookWith(changes))).toBe(says)
  })
})

test('a missing coat is warm enough without only when that is true', () => {
  const { outer: _outer, ...withoutCoat } = warmOutfit
  const items = [{ ...blackRaincoat, status: 'laundry' as const }]
  const coatIn = (weather: Weather) =>
    decisionOn('outer', lookWith({ items, weather }, withoutCoat))

  expect(coatIn({ ...cold, coldest: 0 })).toBe('No clean one fits')
  expect(coatIn({ ...mild, wet: { kind: 'rain', from: 8, to: 18 } })).toBe('No clean one fits')
  expect(coatIn(mild)).toBe('Warm enough without')
})

test('a belt goes with the footwear, and with sneakers it goes with the trousers', () => {
  const belt = clothes('belt', { type: 'belt', primaryColor: 'brown' })
  const sneakers = clothes('sneakers', { type: 'sneakers', warmth: 'light', waterproofing: 'none' })

  expect(decisionOn('belt', lookWith({ items: [belt] }))).toBe('With the footwear')
  expect(
    decisionOn('belt', lookWith({ items: [belt] }, { ...warmOutfit, footwear: sneakers })),
  ).toBe('With the trousers')
})

test('the note names what the rain gets through', () => {
  expect(noteOn(lookWith({ weather: rainy }), true)).toBe(
    'Warm enough for 7°. Jacket and footwear are waterproof.',
  )
  expect(noteOn(lookWith({ weather: rainy }, { ...warmOutfit, footwear: blackShoes }), true)).toBe(
    'Warm enough for 7°. Only partly waterproof: “black shoes”.',
  )
})

test('the note says when an outfit is far from ideal', () => {
  const turtleneck = clothes('turtleneck', { type: 'turtleneck', warmth: 'medium' })
  const casualBoots: Item = { ...brownBoots, formality: 2 }
  const underSweater = { ...warmOutfit, base: turtleneck, footwear: casualBoots }

  expect(noteOn(lookWith({}, underSweater), true)).toBe(
    'Not ideal, but it works. Warm enough for 4°.',
  )
  expect(noteOn(lookWith({}), true)).toBe('Warm enough for 4°.')
})

test('the note does not promise more than the clothes can', () => {
  const { outer: _outer, ...withoutCoat } = warmOutfit

  expect(noteOn(lookWith({ weather: { ...cold, coldest: 0 } }), true)).toBe(
    'It may feel cold at 0°.',
  )
  expect(noteOn(lookWith({ weather: { ...cold, coldest: -20 } }, withoutCoat), true)).toBe(
    'This is too cold for −20°.',
  )
  expect(noteOn(lookWith({}), false)).toBe('There’s no forecast, so this is for a dry day at 4°.')
})

describe('about an outfit around one item', () => {
  const next = { occasion: 'work', hasUnlocked: false } as const
  const only = { kind: 'only-one' } as const
  const nothing = (because: 'too-cold' | 'too-warm' | 'clash') =>
    messageAround(
      burgundySweater,
      'work',
      { ...next, answer: { kind: 'nothing-fits', because } },
      cold,
    )

  test('it says why there is none', () => {
    expect(nothing('too-cold')).toBe('Nothing clean makes “burgundy sweater” warm enough for 4°.')
    expect(nothing('too-warm')).toBe('Every outfit with “burgundy sweater” is too warm for 8°.')
    expect(nothing('clash')).toBe('Nothing clean goes with “burgundy sweater”.')
  })

  test('it says what else has changed', () => {
    const outfit = { kind: 'outfit', outfit: warmOutfit, startsOver: false } as const

    expect(messageAround(scarf, 'work', { ...next, answer: outfit }, cold)).toBeUndefined()
    expect(messageAround(scarf, 'work', { ...next, answer: only }, cold)).toBe(
      'This is the only outfit with “scarf” today.',
    )
    expect(
      messageAround(scarf, 'relax', { ...next, answer: outfit, hasUnlocked: true }, cold),
    ).toBe(
      '“scarf” isn’t for casual wear, so this is for work. It doesn’t go with what you locked, so that’s unlocked now.',
    )
  })
})
