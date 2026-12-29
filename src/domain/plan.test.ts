import { describe, expect, test } from 'vitest'

import type { Item } from './item.ts'
import type { Weather } from './outfit-score.ts'
import { piecesOf } from './outfit.ts'
import {
  choose,
  EMPTY_PLAN,
  goBack,
  lookFor,
  planFor,
  planSchema,
  replace,
  suitUp,
  suitUpWith,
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

const around = (item: Item, plan: Plan = EMPTY_PLAN, clothesNow: readonly Item[] = items) =>
  suitUpWith(item, plan, { ...conditions, items: clothesNow }, 0)

const back = (plan: Plan, clothesNow?: readonly Item[]) => {
  const previous = goBack(plan, lookOf(plan, clothesNow))
  if (!previous) throw new Error('There is no previous outfit.')

  return previous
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

test('editing a jacket rules out the old pairing on Today and Previous, even with both pieces locked', () => {
  const blazer = clothes('blazer', { type: 'blazer', warmth: 'warm' })
  const jacket = clothes('jacket', { type: 'jacket', warmth: 'medium', waterproofing: 'full' })
  const others = [lightBlueShirt, beigeChinos, brownBoots, blazer, burgundySweater]
  const wardrobe = [...others, jacket]
  const both = planSchema.parse({
    ...EMPTY_PLAN,
    suggestions: {
      work: {
        pieces: {
          base: lightBlueShirt.id,
          middle: blazer.id,
          outer: jacket.id,
          bottom: beigeChinos.id,
          footwear: brownBoots.id,
        },
        earlier: [],
        locked: [jacket.id, blazer.id],
        picked: [],
        choices: { middle: 'wear', outer: 'wear' },
      },
    },
  })
  expect(lookOf(both, wardrobe).outfit.outer?.name).toBe('jacket')
  expect(lookOf(both, wardrobe).outfit.middle?.name).toBe('blazer')

  const corrected = [...others, { ...jacket, fitsOverBlazer: false }]
  const now = { ...conditions, items: corrected }
  expect(lookFor(both, now)).toBeUndefined()
  const next = suitUp(both, now, 0).plan
  const fresh = lookOf(next, corrected)
  expect(fresh.outfit.outer?.name).toBe('jacket')
  expect(fresh.outfit.middle?.name).toBe('burgundy sweater')
  expect(goBack(next, fresh)).toBeUndefined()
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

describe('an outfit around one item', () => {
  test('has it locked, also when it is the first outfit of the day', () => {
    const { plan } = around(navySweater)

    expect(find(plan, 'middle')).toEqual(navySweater)
    expect(lookOf(plan).situation.locked).toEqual([navySweater.id])
    expect(find(suitedUp(plan), 'middle')).toEqual(navySweater)
  })

  test('wears an accessory that the day does not ask for', () => {
    const glasses = clothes('glasses', { type: 'glasses' })
    const withGlasses = [...items, glasses]
    const { plan } = around(glasses, EMPTY_PLAN, withGlasses)

    expect(namesOf(lookOf(plan, withGlasses.slice(0, -1)).accessories)).not.toContain('glasses')
    expect(namesOf(lookOf(plan, withGlasses).accessories)).toContain('glasses')
  })

  test('takes the place of what was locked there, and keeps the other locks', () => {
    const plan = toggleLock(around(burgundySweater).plan, blackShoes.id)
    const next = around(navySweater, plan)

    expect(next.hasUnlocked).toBe(false)
    expect(lookOf(next.plan).situation.locked).toEqual([blackShoes.id, navySweater.id])
    expect(find(next.plan, 'footwear')).toEqual(blackShoes)
  })

  test('takes back a choice to go without it', () => {
    const plan = suitedUp()
    const without = choose(plan, lookOf(plan), 'middle', 'without')

    expect(find(around(navySweater, without).plan, 'middle')).toEqual(navySweater)
  })

  test('unlocks the others when nothing goes with all of them', () => {
    const sneakers = clothes('sneakers', {
      type: 'sneakers',
      warmth: 'medium',
      waterproofing: 'none',
      formality: 2,
    })
    const plan = toggleLock(around(grayTrousers).plan, blackShoes.id)
    const casual = clothes('casual top', { type: 't-shirt', warmth: 'warm', formality: 2 })
    const next = around(casual, plan, [...items, sneakers, casual])

    expect(next.hasUnlocked).toBe(true)
    expect(lookOf(next.plan, [...items, sneakers, casual]).situation.locked).toEqual([casual.id])
  })

  test('changes to an occasion that the item is for', () => {
    const forDate = clothes('red trousers', {
      type: 'trousers',
      warmth: 'medium',
      occasions: ['relax', 'date'],
    })
    const { plan } = around(forDate, EMPTY_PLAN, [...items, forDate])

    expect(plan.occasion).toBe('date')
    expect(lookOf(plan, [...items, forDate]).outfit.bottom).toEqual(forDate)
  })

  test('leaves the plan alone and says why when nothing goes with it', () => {
    const suited = suitedUp()
    const plan = choose(suited, lookOf(suited), 'outer', 'without')
    const frost = { ...conditions, weather: { ...weather, coldest: -15, warmest: -10 } }
    const { answer, ...next } = suitUpWith(burgundySweater, plan, frost, 0)

    expect(answer).toEqual({ kind: 'nothing-fits', because: 'too-cold' })
    expect(next).toEqual({ plan, hasUnlocked: false })
  })

  test('is the present one when there is no other', () => {
    const only = [lightBlueShirt, navySweater, blackRaincoat, grayTrousers, blackShoes]
    let { plan } = around(navySweater, EMPTY_PLAN, only)
    plan = choose(plan, lookOf(plan, only), 'outer', 'wear')
    const next = around(navySweater, unlockAll(plan), only)

    expect(next.answer.kind).toBe('only-one')
    expect(lookOf(next.plan, only).situation.locked).toEqual([navySweater.id])
  })
})

describe('Previous', () => {
  test('needs another outfit', () => {
    const plan = suitedUp()

    expect(goBack(plan, lookOf(plan))).toBeUndefined()
    expect(goBack(suitedUp(plan), lookOf(suitedUp(plan)))).toBeDefined()
  })

  test('goes through what was shown and comes round to the last one', () => {
    const first = suitedUp()
    const second = suitedUp(first)
    const third = suitedUp(second)

    expect(new Set([first, second, third].map((plan) => wornIn(plan).join())).size).toBe(3)
    expect(wornIn(back(third))).toEqual(wornIn(second))
    expect(wornIn(back(back(third)))).toEqual(wornIn(first))
    expect(wornIn(back(back(back(third))))).toEqual(wornIn(third))
  })

  test('brings back what was replaced in the outfit, and its scarf', () => {
    const scarves = [...items, clothes('second scarf', { type: 'scarf', warmth: 'medium' })]
    const again = (plan: Plan) => suitUp(plan, { ...conditions, items: scarves }, 0).plan
    const namesIn = (plan: Plan) => {
      const { outfit, accessories } = lookOf(plan, scarves)

      return namesOf([...piecesOf(outfit), ...accessories])
    }
    const first = again(EMPTY_PLAN)
    const replacedShoes = replace(first, lookOf(first, scarves), find(first, 'footwear'))
    if (!replacedShoes) throw new Error('There are no other shoes.')
    const second = again(replacedShoes.plan)

    expect(namesIn(second)).not.toEqual(namesIn(replacedShoes.plan))
    expect(namesIn(back(second, scarves))).toEqual(namesIn(replacedShoes.plan))
  })

  test('works after everything was shown and the round starts over', () => {
    const only = [lightBlueShirt, navySweater, burgundySweater, blackRaincoat, grayTrousers]
    const few = { ...conditions, items: [...only, blackShoes] }
    let plan = suitUp(EMPTY_PLAN, few, 0).plan
    let before = plan
    let startsOver = false
    while (!startsOver) {
      before = plan
      const next = suitUp(plan, few, 0)
      if (next.answer.kind !== 'outfit') throw new Error('There is only one outfit.')
      startsOver = next.answer.startsOver
      plan = next.plan
    }

    expect(lookOf(back(plan, few.items), few.items).outfit).toEqual(
      lookOf(before, few.items).outfit,
    )
  })

  test('skips an outfit with a piece in the laundry', () => {
    const first = suitedUp()
    const second = suitedUp(first)
    const onlyInFirst = piecesOf(lookOf(first).outfit).find(
      (item) => !piecesOf(lookOf(second).outfit).includes(item),
    )
    if (!onlyInFirst) throw new Error('Again changed nothing.')

    expect(goBack(second, lookOf(second, withInLaundry(onlyInFirst)))).toBeUndefined()
  })

  test('takes back a lock and a choice that the outfit does not keep to', () => {
    const first = suitedUp()
    const other = find(first, 'middle') === navySweater ? burgundySweater : navySweater
    const next = around(other, toggleLock(first, scarf.id)).plan
    expect(lookOf(back(next)).situation.locked).toEqual([scarf.id])

    const without = choose(next, lookOf(next), 'middle', 'without')
    expect(lookOf(back(without)).situation.choices).toEqual({})
    expect(wornIn(back(without))).toEqual(wornIn(first))
  })

  test('works with a plan from before it, which has no accessories', () => {
    const pieces = { base: lightBlueShirt.id, bottom: grayTrousers.id, footwear: blackShoes.id }
    const suggestion = suitedUp().suggestions.work
    const saved = { ...EMPTY_PLAN, suggestions: { work: { ...suggestion, earlier: [pieces] } } }

    expect(namesOf(piecesOf(lookOf(back(planSchema.parse(saved))).outfit))).toEqual([
      'light blue shirt',
      'gray trousers',
      'black shoes',
    ])
  })
})
