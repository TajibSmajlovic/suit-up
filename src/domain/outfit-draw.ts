import { MAIN_SLOTS, type MainSlot } from './item-types.ts'
import type { Item, ItemId } from './item.ts'
import type { Outfit, PieceIds } from './outfit.ts'
import type { Situation } from './situation.ts'
import {
  LESS_LIKELY_AFTER,
  OUTER_BALANCE,
  RECENT_WEIGHTS,
  REPEAT_COST,
  REPEATED_FOOTWEAR_COST,
  REPEATED_LOOK,
  ROTATION,
} from './suggestion-rules.ts'
import type { WearByItem } from './worn.ts'

export type Rated = Readonly<{ outfit: Outfit; points: number }>

type Draw = Readonly<{
  rated: readonly Rated[]
  random: number
  situation: Pick<Situation, 'items' | 'locked'>
  shown: readonly PieceIds[]
  /** Only good, warm outfits take part in rotation. */
  wear: WearByItem | undefined
}>

/** Only the shortlist takes part. Changing the odds can never admit a rejected outfit. */
export function pickOne({ rated, random, situation, shown, wear }: Draw): Outfit | undefined {
  if (rated.length < 2) return rated[0]?.outfit

  const best = rated.reduce((most, { points }) => Math.max(most, points), 0)
  const repeatCost = repeatsIn(shown, situation)
  const rotationCost = rotationIn(rated, wear)
  const balance = balanceIn(rated, best, wear !== undefined)
  const chances = rated.map(({ outfit, points }) => {
    const cost = repeatCost(outfit) + rotationCost(outfit)
    return Math.exp((points - best - cost) / LESS_LIKELY_AFTER) * balance(outfit, points)
  })
  let left = random * chances.reduce((sum, chance) => sum + chance, 0)
  const index = chances.findIndex((chance) => {
    left -= chance
    return left <= 0
  })

  // If rounding leaves a little over, at(-1) picks the last outfit.
  return rated.at(index)?.outfit
}

/** A base shares its chance across all its outfits. Give a coat with few excellent
 * combinations a lift only in those combinations, even if it needs different shoes. */
function balanceIn(rated: readonly Rated[], best: number, warm: boolean) {
  const bases = new Map<ItemId, number>()
  const outers = new Map<ItemId, number>()
  const close = best - OUTER_BALANCE.within
  let most = 0
  for (const {
    outfit: { base, outer },
    points,
  } of rated) {
    bases.set(base.id, (bases.get(base.id) ?? 0) + 1)
    if (!warm || !outer || points < close) continue
    const count = (outers.get(outer.id) ?? 0) + 1
    outers.set(outer.id, count)
    most = Math.max(most, count)
  }

  return ({ base, outer }: Outfit, points: number) => {
    const count = outer && points >= close && outers.get(outer.id)
    const lift = count ? Math.min(OUTER_BALANCE.maxLift, Math.sqrt(most / count)) : 1
    return lift / (bases.get(base.id) ?? 1)
  }
}

/** Compare each piece with its least worn alternative. A lock or the only pair of
 * winter boots therefore uses none of the rotation allowance. */
function rotationIn(rated: readonly Rated[], wear: WearByItem | undefined) {
  if (!wear?.size) return () => 0

  const least = new Map<MainSlot, number>()
  for (const { outfit } of rated) {
    for (const slot of MAIN_SLOTS) {
      const item = outfit[slot]
      if (!item) continue
      const days = wear.get(item.id)?.recent ?? 0
      least.set(slot, Math.min(least.get(slot) ?? Infinity, days))
    }
  }

  return (outfit: Outfit) => {
    let extra = 0
    for (const slot of MAIN_SLOTS) {
      const item = outfit[slot]
      if (item) extra += (wear.get(item.id)?.recent ?? 0) - (least.get(slot) ?? 0)
    }
    return ROTATION.maxCost * Math.min(1, extra / ROTATION.fullAfter)
  }
}

function repeatsIn(shown: readonly PieceIds[], { items, locked }: Draw['situation']) {
  if (!shown.length) return () => 0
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

  const byId = new Map(items.map((item) => [item.id, item]))
  const recent = shown
    .slice(-REPEATED_LOOK.window)
    .map(({ outer, middle, base, bottom, footwear }) => {
      const top = middle ?? base
      return {
        outer: outer && byId.get(outer),
        top: top && byId.get(top),
        bottom: bottom && byId.get(bottom),
        footwear,
      }
    })

  return (outfit: Outfit) => {
    let cost = 0
    for (const slot of MAIN_SLOTS) {
      const item = outfit[slot]
      if (item) cost += costs.get(item.id) ?? 0
    }
    const { outer, middle, base, bottom, footwear } = outfit
    if (recent.some((look) => look.bottom?.id === bottom.id && look.footwear === footwear.id)) {
      cost += REPEATED_LOOK.bottomAndShoes
    }
    if (
      recent.some(
        (look) =>
          looksLike(look.outer, outer) &&
          looksLike(look.top, middle ?? base) &&
          looksLike(look.bottom, bottom),
      )
    ) {
      cost += REPEATED_LOOK.silhouette
    }
    return cost
  }
}

function looksLike(one: Item | undefined, other: Item | undefined) {
  return (
    one?.type === other?.type &&
    one?.primaryColor === other?.primaryColor &&
    one?.pattern === other?.pattern
  )
}
