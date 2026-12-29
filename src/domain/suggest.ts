import { goesWithFootwear } from './accessories.ts'
import { MAIN_SLOTS, type MainSlot } from './item-types.ts'
import type { Item, ItemId } from './item.ts'
import {
  demandsOf,
  feelOf,
  feelsCold,
  insideOf,
  isClash,
  rate,
  rateOutfit,
  traitsOf,
  type Inside,
  type LastWorn,
  type Verdict,
  type Weather,
} from './outfit-score.ts'
import {
  differences,
  INSIDE_SLOTS,
  layersFit,
  withPiece,
  type Outfit,
  type PieceIds,
} from './outfit.ts'
import { cleanIn, lockedIn, preferring, type Situation } from './situation.ts'
import {
  BOOTS_BELOW,
  CLOSE_TO_BEST,
  GOOD_FROM,
  LAYERS_BELOW,
  LESS_LIKELY_AFTER,
  NEW_PIECES,
  NO_REPEAT_DAYS,
  RECENT_WEIGHTS,
  REPEAT_COST,
  SHORTS_FROM,
  REPEATED_FOOTWEAR_COST,
  TURTLENECKS_BELOW,
  WARM_BASES_BELOW,
} from './suggestion-rules.ts'

/** The parts that an outfit cannot do without. */
export type NeededSlot = 'base' | 'bottom' | 'footwear'

export type Answer =
  | {
      kind: 'outfit'
      outfit: Outfit
      /** Everything was shown already, so the round begins again. */
      startsOver: boolean
    }
  /** The outfit shown last is the only one there is. */
  | { kind: 'only-one' }
  /** Nothing clean for these slots. */
  | { kind: 'missing'; slots: readonly NeededSlot[] }
  | { kind: 'nothing-fits'; because: 'clash' | 'too-cold' | 'too-warm' }

/**
 * Chooses clothes and footwear.
 *
 * @param shown What was suggested already, oldest first. The answer is always something else.
 * @param random From 0 to 1. The same number gives the same answer.
 */
export function suggest(situation: Situation, shown: readonly PieceIds[], random: number): Answer {
  const slots = missingSlots(situation)
  if (slots.length > 0) return { kind: 'missing', slots }

  const pools = poolsFor(situation)
  const freeSlots = Object.values(pools).filter((pool) => pool.length > 1).length
  const newPieces = freeSlots > NEW_PIECES ? NEW_PIECES : 1
  const lately = situation.worn
    .filter(({ daysAgo }) => daysAgo <= NO_REPEAT_DAYS)
    .map(({ pieces }) => pieces)
  const rounds = [
    { shown: [...shown, ...lately], newPieces, startsOver: false },
    { shown: [...shown, ...lately], newPieces: 1, startsOver: false },
    { shown, newPieces: 1, startsOver: false },
    { shown: shown.slice(-1), newPieces: 1, startsOver: true },
  ]

  const repeats = repeatCosts(shown, situation.locked)
  for (const { startsOver, ...round } of rounds) {
    const outfit = pickOne(findBest(pools, situation, round), random, repeats)
    if (outfit) return { kind: 'outfit', outfit, startsOver }
  }

  return whyNothing(pools, situation)
}

function repeatCosts(shown: readonly PieceIds[], locked: readonly ItemId[]) {
  const costs = new Map<ItemId, number>()
  const pair = shown.at(-1)?.footwear
  if (pair && pair === shown.at(-2)?.footwear && !locked.includes(pair)) {
    costs.set(pair, REPEATED_FOOTWEAR_COST)
  }

  for (const [index, weight] of RECENT_WEIGHTS.entries()) {
    const previous = shown.at(-1 - index)
    if (!previous) break
    for (const slot of MAIN_SLOTS) {
      const id = previous[slot]
      if (!id || locked.includes(id)) continue
      costs.set(id, (costs.get(id) ?? 0) + weight * REPEAT_COST[slot])
    }
  }
  return costs
}

/** By item, because an item can be part of many outfits. */
function lastWornIn({ worn }: Situation): LastWorn {
  const lastWorn = new Map<ItemId, number>()
  for (const { pieces, daysAgo } of worn) {
    for (const slot of MAIN_SLOTS) {
      const id = pieces[slot]
      if (id) lastWorn.set(id, Math.min(daysAgo, lastWorn.get(id) ?? Infinity))
    }
  }

  return lastWorn
}

/** Where there is nothing clean for this occasion and season. */
export function missingSlots(situation: Situation): NeededSlot[] {
  return (['base', 'bottom', 'footwear'] as const).filter(
    (slot) => neededPool(slot, situation).length === 0,
  )
}

type Pools = Readonly<
  Record<NeededSlot, readonly Item[]> & Record<'middle' | 'outer', readonly (Item | undefined)[]>
>

function poolsFor(situation: Situation): Pools {
  return {
    base: neededPool('base', situation),
    bottom: neededPool('bottom', situation),
    footwear: neededPool('footwear', situation),
    middle: layerPool('middle', situation),
    outer: layerPool('outer', situation),
  }
}

function neededPool(slot: NeededSlot, situation: Situation): readonly Item[] {
  const locked = lockedIn(slot, situation)

  return locked ? [locked] : plainForWork(cleanFor(slot, situation), situation)
}

/** A layer that is left out stands as `undefined` among the items. */
function layerPool(slot: 'middle' | 'outer', situation: Situation): readonly (Item | undefined)[] {
  const { choices, weather } = situation
  const locked = lockedIn(slot, situation)
  if (locked) return [locked]
  if (choices[slot] === 'without') return [undefined]

  const isWanted = choices[slot] === 'wear'
  const isWarm = weather.coldest >= LAYERS_BELOW
  // Over a base in warm rain, an umbrella does as well as an outer layer.
  if (!isWanted && isWarm && (slot === 'middle' || !weather.wet)) return [undefined]

  const forToday = cleanFor(slot, situation)
  const pool = plainForWork(
    isWanted && forToday.length === 0 ? cleanIn(slot, situation) : forToday,
    situation,
  )
  const isNeeded = isWanted || (slot === 'outer' && weather.wet !== undefined && !isWarm)

  return isNeeded && pool.length > 0 ? pool : [undefined, ...pool]
}

/** Text and pictures stay at home, after the weather had its say: a plain turtleneck is no answer to the heat. */
function plainForWork(items: readonly Item[], { occasion }: Situation): readonly Item[] {
  return occasion === 'work' ? preferring(items, ({ hasGraphic }) => !hasGraphic) : items
}

function cleanFor(slot: MainSlot, situation: Situation): readonly Item[] {
  const { items, occasion, weather, locked } = situation
  const clean = cleanIn(slot, situation).filter(
    (item) => item.occasions.includes(occasion) && isInSeason(item, weather),
  )
  if (slot === 'base') return coolEnough(clean, weather)

  const dry = weather.wet ? preferring(clean, keepsSomeRainOut) : clean
  const belt = items.find(({ id, type }) => type === 'belt' && locked.includes(id))

  return belt && slot === 'footwear'
    ? preferring(dry, (footwear) => goesWithFootwear(belt, footwear))
    : dry
}

function isInSeason({ type }: Item, { coldest }: Weather): boolean {
  if (type === 'shorts') return coldest >= SHORTS_FROM

  return type !== 'boots' || coldest < BOOTS_BELOW
}

/** Leaves out the tops that are too much for a warm day, as long as there are others. */
function coolEnough(bases: readonly Item[], { coldest, warmest }: Weather): readonly Item[] {
  const withoutTurtlenecks =
    warmest < TURTLENECKS_BELOW ? bases : preferring(bases, ({ type }) => type !== 'turtleneck')

  return coldest < WARM_BASES_BELOW
    ? withoutTurtlenecks
    : preferring(withoutTurtlenecks, (item) => item.type !== 'long-sleeve' && !isWarmest(item))
}

const isWarmest = (item: Item) => 'warmth' in item && item.warmth === 'warm'

const keepsSomeRainOut = (item: Item) => !('waterproofing' in item) || item.waterproofing !== 'none'

/** The items that go with the rest of an outfit in this slot, best first. The present one is among them. */
export function replacementsFor(slot: MainSlot, outfit: Outfit, situation: Situation): Item[] {
  return rateIn(slot, outfit, situation).flatMap(({ item, points }) =>
    item && (points !== undefined || item.id === outfit[slot]?.id) ? [item] : [],
  )
}

/** The best layer for this outfit, or nothing when it is better without one or the owner wants none. */
export function layerFor(
  slot: 'middle' | 'outer',
  outfit: Outfit,
  situation: Situation,
): Item | undefined {
  return rateIn(slot, outfit, situation)[0]?.item
}

function rateIn(slot: MainSlot, outfit: Outfit, situation: Situation) {
  const pool: Pools['outer'] = poolsFor(situation)[slot]
  const lastWorn = lastWornIn(situation)

  return pool
    .flatMap((item) => {
      const candidate = withPiece(outfit, slot, item)
      // Even the last layer left in Wear mode must fit.
      if (!layersFit(candidate.middle, candidate.outer)) return []
      const verdict = rateOutfit(candidate, situation, lastWorn)
      const points = typeof verdict === 'number' ? verdict : undefined
      const preferred =
        points !== undefined &&
        points >= GOOD_FROM &&
        feelOf(candidate, situation.weather) !== 'cold'

      return [{ item, points, preferred }]
    })
    .toSorted(
      (one, other) =>
        Number(other.preferred) - Number(one.preferred) ||
        (other.points ?? -1) - (one.points ?? -1),
    )
}

type Rated = Readonly<{ outfit: Outfit; points: number }>
type Round = Readonly<{ shown: readonly PieceIds[]; newPieces: number }>

/** Keep the best alternatives until a good, warm outfit passes the same novelty check. */
function findBest(pools: Pools, situation: Situation, { shown, newPieces }: Round): Rated[] {
  const demands = demandsOf(situation.weather)
  const lastWorn = lastWornIn(situation)
  const outers = pools.outer.map((item) => withTraits(item, lastWorn))
  let best = 0
  let found: Rated[] = []
  let hasWarmChoice = false

  forEachInside(pools, lastWorn, (inside, pieces) => {
    // Only a few get as far as being compared, and with a full wardrobe comparing all of them takes long.
    let alike: readonly PieceIds[] | undefined

    for (const outer of outers) {
      const points = rate(inside, outer.traits, demands, situation.occasion)
      if (typeof points !== 'number') continue
      const preferred = points >= GOOD_FROM && !feelsCold(inside, outer.traits, demands)
      if (hasWarmChoice && !preferred) continue
      if (preferred === hasWarmChoice && points < best - CLOSE_TO_BEST) continue

      // The other ones differ enough already, whatever goes on top.
      alike ??= shown.filter((other) => differences(pieces, other, INSIDE_SLOTS) < newPieces)
      const outfit = { ...pieces, outer: outer.item }
      if (alike.some((other) => differences(outfit, other) < newPieces)) continue

      if (preferred && !hasWarmChoice) {
        hasWarmChoice = true
        best = 0
        found = []
      }
      if (points > best) {
        best = points
        found = found.filter((rated) => rated.points >= best - CLOSE_TO_BEST)
      }
      found.push({ outfit, points })
    }
  })

  return found
}

/**
 * At random, where a better one has a better chance. Outfits with the same base share theirs, or a top that
 * goes with every sweater would push out one that is worn alone.
 */
function pickOne(
  rated: readonly Rated[],
  random: number,
  repeats: ReadonlyMap<ItemId, number>,
): Outfit | undefined {
  const best = rated.reduce((most, { points }) => Math.max(most, points), 0)
  const withBase = new Map<ItemId, number>()
  for (const { outfit } of rated) {
    withBase.set(outfit.base.id, (withBase.get(outfit.base.id) ?? 0) + 1)
  }
  const chances = rated.map(({ outfit, points }) => {
    let cost = 0
    for (const slot of MAIN_SLOTS) {
      const item = outfit[slot]
      if (item) cost += repeats.get(item.id) ?? 0
    }
    return (
      Math.exp((points - best - cost) / LESS_LIKELY_AFTER) / (withBase.get(outfit.base.id) ?? 1)
    )
  })
  let left = random * chances.reduce((sum, chance) => sum + chance, 0)
  const index = chances.findIndex((chance) => {
    left -= chance

    return left <= 0
  })

  // Rounding can leave a little over after the last one, and then `at(-1)` is that last one.
  return rated.at(index)?.outfit
}

function whyNothing(pools: Pools, { weather, occasion }: Situation): Answer {
  const demands = demandsOf(weather)
  const outers = pools.outer.map((item) => traitsOf(item))
  const verdicts = new Set<Verdict | 'fits'>()

  forEachInside(pools, new Map(), (inside) => {
    for (const outer of outers) {
      const verdict = rate(inside, outer, demands, occasion)
      verdicts.add(typeof verdict === 'number' ? 'fits' : verdict)
    }
  })
  if (verdicts.has('fits')) return { kind: 'only-one' }
  const because = (['too-cold', 'too-warm'] as const).find((reason) => verdicts.has(reason))

  return { kind: 'nothing-fits', because: because ?? 'clash' }
}

/** Goes through all the clothes that can be under an outer layer, apart from those that clash. */
function forEachInside(
  pools: Pools,
  lastWorn: LastWorn,
  visit: (inside: Inside, pieces: Omit<Outfit, 'outer'>) => void,
): void {
  const prepare = <Piece extends Item | undefined>(pool: readonly Piece[]) =>
    pool.map((item) => withTraits(item, lastWorn))
  const bottoms = prepare(pools.bottom)
  const pairs = prepare(pools.footwear)
  const middles = prepare(pools.middle)

  for (const base of prepare(pools.base)) {
    for (const bottom of bottoms) {
      for (const footwear of pairs) {
        for (const middle of middles) {
          const inside = insideOf({
            base: base.traits,
            middle: middle.traits,
            bottom: bottom.traits,
            footwear: footwear.traits,
          })
          if (isClash(inside.traits)) continue

          visit(inside, {
            base: base.item,
            middle: middle.item,
            bottom: bottom.item,
            footwear: footwear.item,
          })
        }
      }
    }
  }
}

const withTraits = <Piece extends Item | undefined>(item: Piece, lastWorn: LastWorn) => ({
  item,
  traits: traitsOf(item, lastWorn),
})
