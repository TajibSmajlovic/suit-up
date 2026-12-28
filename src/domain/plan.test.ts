import { describe, expect, test } from 'vitest'

import type { Item } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { piecesOf } from './outfit.ts'
import {
  choose,
  EMPTY_PLAN,
  lookFor,
  planFor,
  planSchema,
  replace,
  suitUp,
  toggleLock,
  unlockAll,
  withOccasion,
  type Plan,
} from './plan.ts'
import {
  beigeChinos,
  blackRaincoat,
  blackShoes,
  brownBoots,
  burgundySweater,
  clothes,
  grayTrousers,
  lightBlueShirt,
  namesOf,
  navySweater,
} from './test-clothes.ts'

const brownBelt = clothes('brown belt', { type: 'belt', primaryColor: 'brown' })
const oldBelt = clothes('old brown belt', { type: 'belt', primaryColor: 'brown', formality: 2 })
const scarf = clothes('scarf', { type: 'scarf', warmth: 'medium' })

const items = [
  lightBlueShirt,
  burgundySweater,
  navySweater,
  blackRaincoat,
  beigeChinos,
  grayTrousers,
  brownBoots,
  blackShoes,
  brownBelt,
  oldBelt,
  scarf,
]
const weather: Weather = { coldest: 4, warmest: 7, sky: 'cloudy' }
const conditions = { items, weather, worn: [] }

const suitedUp = (plan: Plan = EMPTY_PLAN) => suitUp(plan, conditions, 0).plan

function lookOf(plan: Plan, clothesNow: readonly Item[] = items) {
  const look = lookFor(plan, { items: clothesNow, weather, worn: [] })
  if (!look) throw new Error('There is no outfit.')

  return look
}

const withInLaundry = (dirty: Item): Item[] => [
  ...items.filter(({ id }) => id !== dirty.id),
  { ...dirty, status: 'laundry' },
]

const wornIn = (plan: Plan) => {
  const { outfit, accessories } = lookOf(plan)

  return namesOf([...piecesOf(outfit), ...accessories])
}

function find(plan: Plan, slot: 'footwear' | 'middle' | 'outer'): Item {
  const item = lookOf(plan).outfit[slot]
  if (!item) throw new Error(`Nothing is worn as ${slot}.`)

  return item
}

function replaced(plan: Plan, item: Item): Plan {
  const change = replace(plan, lookOf(plan), item)
  if (!change) throw new Error(`Nothing can replace ${item.name}.`)

  return change.plan
}

test('the plan lasts for one day, and the occasion stays for the next', () => {
  const plan = withOccasion(suitedUp(planFor(100, EMPTY_PLAN)), 'date')

  expect(planFor(100, plan)).toEqual(plan)
  expect(planFor(200, plan)).toEqual({
    dayEndsAt: 200,
    isForTonight: false,
    occasion: 'date',
    suggestions: {},
  })
})

test('every occasion has its own outfit', () => {
  const forWork = toggleLock(suitedUp(), brownBoots.id)
  const forDate = withOccasion(forWork, 'date')

  expect(lookFor(forDate, conditions)).toBeUndefined()
  expect(wornIn(withOccasion(suitedUp(forDate), 'work'))).toEqual(wornIn(forWork))
})

test('an outfit is gone when one of its pieces is in the laundry', () => {
  const plan = suitedUp()
  const worn = find(plan, 'footwear')

  expect(lookFor(plan, conditions)).toBeDefined()
  expect(lookFor(plan, { ...conditions, items: withInLaundry(worn) })).toBeUndefined()
})

test('an outfit is gone when one of its pieces became something else', () => {
  const plan = suitedUp()
  const shirt = lookOf(plan).outfit.base
  const asBelt = clothes('belt after all', { type: 'belt', primaryColor: 'brown' })
  const corrected = [...items.filter((item) => item !== shirt), { ...asBelt, id: shirt.id }]

  expect(lookFor(plan, conditions)).toBeDefined()
  expect(lookFor(plan, { ...conditions, items: corrected })).toBeUndefined()
})

test('Again keeps what is locked, until it is unlocked', () => {
  const plan = toggleLock(suitedUp(), burgundySweater.id)
  const locked = [suitedUp(plan), suitedUp(suitedUp(plan))]

  expect(locked.map((next) => find(next, 'middle').name)).toEqual([
    'burgundy sweater',
    'burgundy sweater',
  ])
  expect(lookOf(unlockAll(plan)).situation.locked).toEqual([])
  expect(lookOf(toggleLock(plan, burgundySweater.id)).situation.locked).toEqual([])
})

test('a saved plan from before scarf rotation keeps the outfit and its locks', () => {
  const saved = {
    ...EMPTY_PLAN,
    suggestions: {
      work: {
        pieces: { base: lightBlueShirt.id, bottom: grayTrousers.id, footwear: blackShoes.id },
        earlier: [],
        choices: {},
        locked: [lightBlueShirt.id],
        picked: [],
      },
    },
  }
  const look = lookOf(planSchema.parse(saved))
  expect(namesOf(piecesOf(look.outfit))).toEqual([
    'light blue shirt',
    'gray trousers',
    'black shoes',
  ])
  expect(look.situation.locked).toEqual([lightBlueShirt.id])
})

test('Again turns to another equally good scarf unless the current one is locked', () => {
  const second = clothes('second scarf', { type: 'scarf', warmth: 'medium' })
  const withScarves = { ...conditions, items: [...items, second] }
  const next = (plan: Plan) => suitUp(plan, withScarves, 0).plan
  const scarfOf = (plan: Plan) =>
    lookOf(plan, withScarves.items).accessories.find((item) => item.type === 'scarf')
  const first = next(EMPTY_PLAN)
  const current = scarfOf(first)
  if (!current) throw new Error('No scarf on a cold day.')

  expect(new Set([current.name, scarfOf(next(first))?.name])).toEqual(
    new Set(['scarf', 'second scarf']),
  )
  expect(scarfOf(next(toggleLock(first, current.id)))).toEqual(current)
})

test('a lock waits while its item is in the laundry', () => {
  const plan = toggleLock(suitedUp(), scarf.id)

  expect(lookOf(plan, withInLaundry(scarf)).situation.locked).toEqual([])
  expect(lookOf(plan).situation.locked).toEqual([scarf.id])
})

describe('Replace', () => {
  test('changes one piece, and comes back to the first one at the end', () => {
    const plan = suitedUp()
    const first = find(plan, 'middle')
    const second = replaced(plan, first)
    const third = replaced(second, find(second, 'middle'))

    expect(find(second, 'middle')).not.toEqual(first)
    expect(find(second, 'footwear')).toEqual(find(plan, 'footwear'))
    expect(find(third, 'middle')).toEqual(first)
  })

  test('works for a locked piece, and unlocks it', () => {
    const plan = suitedUp()
    const middle = find(plan, 'middle')
    const next = replaced(toggleLock(plan, middle.id), middle)

    expect(find(next, 'middle')).not.toEqual(middle)
    expect(lookOf(next).situation.locked).toEqual([])
  })

  test('puts in another accessory, for this outfit only', () => {
    const plan = suitedUp(toggleLock(suitedUp(), brownBoots.id))
    expect(wornIn(plan)).toContain('brown belt')

    const next = replaced(plan, brownBelt)

    expect(wornIn(next)).toContain('old brown belt')
    expect(wornIn(next)).not.toContain('brown belt')
    expect(wornIn(suitedUp(next))).toContain('brown belt')
  })

  test('gives up when there is nothing else', () => {
    const plan = suitedUp()

    expect(replace(plan, lookOf(plan), scarf)).toBeUndefined()
  })
})

describe('a choice', () => {
  test('changes the outfit at once, and holds for Again', () => {
    const plan = suitedUp()
    const without = choose(plan, lookOf(plan), 'middle', 'without')

    expect(lookOf(without).outfit.middle).toBeUndefined()
    expect(lookOf(without).outfit.base).toEqual(lookOf(plan).outfit.base)
    expect(lookOf(suitedUp(without)).outfit.middle).toBeUndefined()

    const automatic = choose(without, lookOf(without), 'middle', undefined)
    expect(lookOf(automatic).outfit.middle).toBeDefined()
  })

  test('about an accessory leaves the clothes alone', () => {
    const plan = toggleLock(suitedUp(), scarf.id)
    const without = choose(plan, lookOf(plan), 'scarf', 'without')

    expect(wornIn(without)).toEqual(wornIn(plan).filter((name) => name !== 'scarf'))
    expect(lookOf(without).situation.locked).toEqual([])
  })
})
