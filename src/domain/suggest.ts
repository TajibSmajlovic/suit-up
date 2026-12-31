import { goesWithFootwear } from './accessories.ts'
import type { MainSlot } from './item-types.ts'
import type { Item } from './item.ts'
import { pickOne, type Rated } from './outfit-draw.ts'
import {
  demandsOf,
  feelOf,
  comfortOf,
  insideOf,
  isClash,
  rate,
  rateOutfit,
  type Inside,
  type Verdict,
  type Weather,
} from './outfit-score.ts'
import { traitsOf } from './outfit-traits.ts'
import {
  differences,
  INSIDE_SLOTS,
  layersFit,
  withPiece,
  type Outfit,
  type PieceIds,
} from './outfit.ts'
import { excludedTogether, isExcluded } from './preferences.ts'
import { cleanIn, lockedIn, preferring, type Situation } from './situation.ts'
import {
  BOOTS_BELOW,
  CLOSE_TO_BEST,
  GOOD_FROM,
  LAYERS_BELOW,
  NEW_PIECES,
  NO_REPEAT_DAYS,
  SHORTS_FROM,
  TURTLENECKS_BELOW,
  WARM_BASES_BELOW,
} from './suggestion-rules.ts'
import { wearByItem, type WearByItem } from './worn.ts'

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
  if (excludedTogether(situation.preferences, situation.locked))
    return { kind: 'nothing-fits', because: 'clash' }
  const slots = missingSlots(situation)
  if (slots.length > 0) return { kind: 'missing', slots }

  const answer = suggestFrom(poolsFor(situation), situation, shown, random)
  if (answer.kind !== 'nothing-fits') return answer
  if (situation.seenTops.length > 0) return suggest({ ...situation, seenTops: [] }, shown, random)
  if (!situation.weather.wet) return answer

  const inAnyOuter = suggestFrom(poolsFor(situation, 'any'), situation, shown, random)

  return inAnyOuter.kind === 'nothing-fits' ? answer : inAnyOuter
}

function suggestFrom(
  pools: Pools,
  situation: Situation,
  shown: readonly PieceIds[],
  random: number,
): Answer {
  const wear = wearByItem(situation.worn)

  for (const { startsOver, ...round } of roundsOf(pools, situation, shown)) {
    const { found, hasComfortableChoice } = shortlistFor(pools, situation, round, wear)
    const outfit = pickOne({
      rated: found,
      random,
      situation,
      shown,
      wear: hasComfortableChoice ? wear : undefined,
    })
    if (outfit) return { kind: 'outfit', outfit, startsOver }
  }

  return whyNothing(pools, situation)
}

type Round = Readonly<{ shown: readonly PieceIds[]; newPieces: number }>

/** Each round is less strict about what counts as something else. */
function roundsOf(
  pools: Pools,
  { worn }: Situation,
  shown: readonly PieceIds[],
): (Round & { startsOver: boolean })[] {
  const freeSlots = Object.values(pools).filter((pool) => pool.length > 1).length
  const newPieces = freeSlots > NEW_PIECES ? NEW_PIECES : 1
  const lately = worn.filter(({ daysAgo }) => daysAgo <= NO_REPEAT_DAYS).map(({ pieces }) => pieces)
  const last = shown.slice(-1)

  return [
    { shown: [...shown, ...lately], newPieces, startsOver: false },
    // What was worn lately waits until nothing else is left, also when the round starts over.
    ...(lately.length
      ? [
          { shown: [...last, ...lately], newPieces: 1, startsOver: true },
          { shown, newPieces: 1, startsOver: false },
        ]
      : []),
    { shown: last, newPieces: 1, startsOver: true },
  ]
}

/** One new piece is enough when more of them would leave only cold or bad outfits. */
function shortlistFor(
  pools: Pools,
  situation: Situation,
  { shown, newPieces }: Round,
  wear: WearByItem,
): Shortlist {
  const strict = findBest(pools, situation, { shown, newPieces }, wear)
  if (newPieces === 1 || strict.hasComfortableChoice) return strict

  const relaxed = findBest(pools, situation, { shown, newPieces: 1 }, wear)

  return relaxed.rank > strict.rank || strict.found.length === 0 ? relaxed : strict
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

/** In rain or snow, a wet coat is better than no outfit, so `any` lets in what `dry` leaves at home. */
type OuterInRain = 'dry' | 'any'

function poolsFor(situation: Situation, outerInRain: OuterInRain = 'dry'): Pools {
  return {
    base: neededPool('base', situation),
    bottom: neededPool('bottom', situation),
    footwear: neededPool('footwear', situation),
    middle: layerPool('middle', situation),
    outer: layerPool('outer', situation, outerInRain),
  }
}

function neededPool(slot: NeededSlot, situation: Situation): readonly Item[] {
  const locked = lockedIn(slot, situation)

  return locked ? [locked] : plainForWork(cleanFor(slot, situation), situation)
}

/** A layer that is left out stands as `undefined` among the items. */
function layerPool(
  slot: 'middle' | 'outer',
  situation: Situation,
  outerInRain: OuterInRain = 'dry',
): readonly (Item | undefined)[] {
  const { choices, weather } = situation
  const locked = lockedIn(slot, situation)
  if (locked) return [locked]
  if (choices[slot] === 'without') return [undefined]

  const isWanted = choices[slot] === 'wear'
  const isWarm = weather.coldest >= LAYERS_BELOW
  // Over a base in warm rain, an umbrella does as well as an outer layer.
  if (!isWanted && isWarm && (slot === 'middle' || !weather.wet)) return [undefined]

  const forToday = cleanFor(slot, situation, outerInRain)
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

function cleanFor(
  slot: MainSlot,
  situation: Situation,
  outerInRain: OuterInRain = 'dry',
): readonly Item[] {
  const { occasion, weather, seenTops } = situation
  const isUnseen = ({ id }: Item) => !seenTops.includes(id)
  const clean = cleanIn(slot, situation).filter(
    (item) => item.occasions.includes(occasion) && isInSeason(item, weather),
  )
  if (slot === 'base') return preferring(coolEnough(clean, weather), isUnseen)
  if (slot === 'middle') return preferring(clean, isUnseen)

  const mayGetWet = slot === 'outer' && outerInRain === 'any'
  const forWeather = weather.wet && !mayGetWet ? forRain(clean) : clean

  return slot === 'footwear' ? goingWithBelt(forWeather, situation) : forWeather
}

function forRain(items: readonly Item[]): readonly Item[] {
  const withSleeves = preferring(items, ({ type }) => type !== 'vest')

  return preferring(withSleeves, keepsSomeRainOut)
}

/** A locked belt stays, so the footwear follows it. */
function goingWithBelt(pairs: readonly Item[], { items, locked }: Situation): readonly Item[] {
  const belt = items.find(({ id, type }) => type === 'belt' && locked.includes(id))

  return belt ? preferring(pairs, (footwear) => goesWithFootwear(belt, footwear)) : pairs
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

/** Leave the layer out when requested or when no layer improves the outfit. */
export function layerFor(
  slot: 'middle' | 'outer',
  outfit: Outfit,
  situation: Situation,
): Item | undefined {
  return rateIn(slot, outfit, situation)[0]?.item
}

function rateIn(slot: MainSlot, outfit: Outfit, situation: Situation) {
  const rated = rateAll(poolsFor(situation)[slot], slot, outfit, situation)
  const hasOne = rated.some(({ points }) => points !== undefined)
  if (hasOne || slot !== 'outer' || !situation.weather.wet) return rated

  return rateAll(poolsFor(situation, 'any')[slot], slot, outfit, situation)
}

function rateAll(pool: Pools['outer'], slot: MainSlot, outfit: Outfit, situation: Situation) {
  const wear = wearByItem(situation.worn)

  return pool
    .flatMap((item) => {
      const candidate = withPiece(outfit, slot, item)
      // Even the last layer left in Wear mode must fit.
      if (!layersFit(candidate.middle, candidate.outer)) return []
      if (isExcluded(situation.preferences, candidate, situation.locked)) return []
      const verdict = rateOutfit(candidate, situation, wear)
      const points = typeof verdict === 'number' ? verdict : undefined
      const preferred = priority(points, feelOf(candidate, situation.weather))

      return [{ item, points, preferred }]
    })
    .toSorted(
      (one, other) => other.preferred - one.preferred || (other.points ?? -1) - (one.points ?? -1),
    )
}

/** Keep the best alternatives until a good, comfortable outfit passes the same novelty check. */
function findBest(
  pools: Pools,
  situation: Situation,
  { shown, newPieces }: Round,
  wear: WearByItem,
): Shortlist {
  const demands = demandsOf(situation.weather)
  const outers = pools.outer.map((item) => withTraits(item, wear))
  const shortlist = new Shortlist()

  forEachInside(pools, wear, (inside, pieces) => {
    // Only a few get as far as being compared, and with a full wardrobe comparing all of them takes long.
    let alike: readonly PieceIds[] | undefined

    for (const outer of outers) {
      const points = rate(inside, outer.traits, demands, situation.occasion)
      if (typeof points !== 'number') continue
      const rank = priority(points, comfortOf(inside, outer.traits, demands))
      if (!shortlist.wants(points, rank)) continue

      // The other ones differ enough already, whatever goes on top.
      alike ??= shown.filter((other) => differences(pieces, other, INSIDE_SLOTS) < newPieces)
      const outfit = { ...pieces, outer: outer.item }
      if (alike.some((other) => differences(outfit, other) < newPieces)) continue

      if (isExcluded(situation.preferences, outfit, situation.locked)) continue
      shortlist.add({ outfit, points }, rank)
    }
  })

  return shortlist
}

/** Among good outfits prefer comfort, then slight warmth, before falling back to everything else. */
function priority(points: number | undefined, feel: ReturnType<typeof feelOf>) {
  if (points === undefined || points < GOOD_FROM || feel === 'cold') return 0
  return feel === 'right' ? 2 : 1
}

class Shortlist {
  found: Rated[] = []
  rank = 0
  get hasComfortableChoice() {
    return this.rank === 2
  }
  #best = 0

  wants(points: number, rank: number): boolean {
    return rank === this.rank ? points >= this.#best - CLOSE_TO_BEST : rank > this.rank
  }

  /** Only for an outfit that it wants. */
  add(rated: Rated, rank: number): void {
    if (rank !== this.rank) {
      this.rank = rank
      this.#best = 0
      this.found = []
    }
    if (rated.points > this.#best) {
      this.#best = rated.points
      this.found = this.found.filter(({ points }) => points >= this.#best - CLOSE_TO_BEST)
    }
    this.found.push(rated)
  }
}

function whyNothing(pools: Pools, situation: Situation): Answer {
  const { weather, occasion } = situation
  const demands = demandsOf(weather)
  const wear = new Map()
  const outers = pools.outer.map((item) => withTraits(item, wear))
  const verdicts = new Set<Verdict | 'fits'>()

  forEachInside(pools, wear, (inside, pieces) => {
    for (const outer of outers) {
      if (
        situation.preferences?.excluded.length &&
        isExcluded(situation.preferences, { ...pieces, outer: outer.item }, situation.locked)
      )
        continue
      const verdict = rate(inside, outer.traits, demands, occasion)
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
  wear: WearByItem,
  visit: (inside: Inside, pieces: Omit<Outfit, 'outer'>) => void,
): void {
  const prepare = <Piece extends Item | undefined>(pool: readonly Piece[]) =>
    pool.map((item) => withTraits(item, wear))
  const pairs = prepare(pools.footwear)
  const middles = prepare(pools.middle)
  const lowers = prepare(pools.bottom).flatMap((bottom) =>
    pairs.map((footwear) => ({ bottom, footwear })),
  )

  for (const base of prepare(pools.base)) {
    for (const { bottom, footwear } of lowers) {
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

const withTraits = <Piece extends Item | undefined>(item: Piece, wear: WearByItem) => ({
  item,
  traits: traitsOf(item, wear),
})
