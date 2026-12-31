import { MAIN_SLOTS, type MainSlot } from './item-types.ts'
import type { Item, ItemId } from './item.ts'
import { lightnessOf } from './outfit-traits.ts'
import { pieceIdsOf, type Outfit, type PieceIds } from './outfit.ts'
import { samePieces } from './preferences.ts'
import type { Situation } from './situation.ts'
import {
  LESS_LIKELY_AFTER,
  BALANCE,
  PREFERENCE,
  DARK_UP_TO,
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
  /** From 0 to 1. The same number gives the same outfit. */
  random: number
  situation: Pick<Situation, 'items' | 'locked' | 'preferences'> & Partial<Pick<Situation, 'worn'>>
  /** What was suggested already, oldest first. */
  shown: readonly PieceIds[]
  /** Only good, comfortable outfits take part in rotation. Without this, nothing rotates. */
  wear: WearByItem | undefined
}>

/** Only the shortlist takes part. Changing the odds can never admit a rejected outfit. */
export function pickOne({ rated, random, situation, shown, wear }: Draw): Outfit | undefined {
  if (rated.length < 2) return rated[0]?.outfit

  const best = rated.reduce((most, { points }) => Math.max(most, points), 0)
  const costOfPieces = repeatedPiecesIn(shown, situation)
  const costOfLook = repeatedLooksIn(shown, situation)
  const costOfRotation = rotationIn(rated, wear)
  const balance = balanceIn(rated, best, wear !== undefined)

  const preference = preferenceIn(situation)
  const chances = rated.map((one) => {
    const { outfit, points } = one
    const cost = costOfPieces(outfit) + costOfLook(outfit) + costOfRotation(outfit)

    const gain = wear && points >= best - BALANCE.within ? preference(outfit) : 0
    return Math.exp((points - best - cost + gain) / LESS_LIKELY_AFTER) * balance(one)
  })

  let left = random * chances.reduce((sum, chance) => sum + chance, 0)
  const index = chances.findIndex((chance) => {
    left -= chance

    return left <= 0
  })

  // When rounding leaves a little over, no index is found, and at(-1) is the last outfit.
  return rated.at(index)?.outfit
}

/** Only confirmed days count toward a familiar top and bottom. */
function preferenceIn({ preferences, worn = [] }: Draw['situation']) {
  const dates = new Map<string, Set<number>>()
  for (const { pieces, daysAgo, planned } of worn) {
    if (
      planned ||
      daysAgo < 0 ||
      daysAgo >= PREFERENCE.days ||
      !pieces.bottom ||
      !(pieces.middle ?? pieces.base)
    )
      continue
    const key = [pieces.middle ?? pieces.base, pieces.bottom].join()
    const days = dates.get(key) ?? new Set<number>()
    days.add(daysAgo)
    dates.set(key, days)
  }
  return (outfit: Outfit) => {
    if (preferences?.favorites.length) {
      const ids = pieceIdsOf(outfit)
      if (preferences.favorites.some((favorite) => samePieces(favorite, ids)))
        return PREFERENCE.favorite
    }
    if (!dates.size) return 0
    const key = [(outfit.middle ?? outfit.base).id, outfit.bottom.id].join()
    return (dates.get(key)?.size ?? 0) >= PREFERENCE.together ? PREFERENCE.familiarPair : 0
  }
}

const BALANCED_SLOTS = ['outer', 'middle', 'footwear'] as const

/**
 * A base shares its chance among all its outfits. Near the best outfit, a piece with few good combinations gets more
 * weight, up to a limit for each slot and for all of them together.
 */
function balanceIn(rated: readonly Rated[], best: number, isWarm: boolean) {
  const isClose = ({ points }: Rated) => isWarm && points >= best - BALANCE.within
  const outfitsWithBase = new Map<ItemId, number>()
  const closeOutfitsWith = new Map<ItemId, number>()
  const most = { outer: 0, middle: 0, footwear: 0 }

  for (const one of rated) {
    countOne(outfitsWithBase, one.outfit.base.id)
    if (!isClose(one)) continue

    for (const slot of BALANCED_SLOTS) {
      const piece = one.outfit[slot]
      if (piece) most[slot] = Math.max(most[slot], countOne(closeOutfitsWith, piece.id))
    }
  }

  const liftOf = (outfit: Outfit) =>
    BALANCED_SLOTS.reduce((lift, slot) => {
      const piece = outfit[slot]
      if (!piece) return lift
      const rarity = most[slot] / (closeOutfitsWith.get(piece.id) ?? 1)

      return lift * Math.min(BALANCE[slot], Math.sqrt(rarity))
    }, 1)

  return (one: Rated) => {
    const lift = isClose(one) ? Math.min(liftOf(one.outfit), BALANCE.total) : 1

    return lift / (outfitsWithBase.get(one.outfit.base.id) ?? 1)
  }
}

/** @returns how many there are now. */
function countOne(counts: Map<ItemId, number>, id: ItemId): number {
  const count = (counts.get(id) ?? 0) + 1
  counts.set(id, count)

  return count
}

/**
 * Compares each piece with the least worn one in its slot. A locked piece or the only pair of winter boots therefore
 * costs nothing.
 */
function rotationIn(rated: readonly Rated[], wear: WearByItem | undefined) {
  if (!wear?.size) return () => 0
  const daysWorn = ({ id }: Item) => wear.get(id)?.recent ?? 0

  const least = new Map<MainSlot, number>()
  for (const { outfit } of rated) {
    for (const slot of MAIN_SLOTS) {
      const item = outfit[slot]
      if (item) least.set(slot, Math.min(least.get(slot) ?? Infinity, daysWorn(item)))
    }
  }

  return (outfit: Outfit) => {
    const extraDays = sumOver(outfit, (item, slot) => daysWorn(item) - (least.get(slot) ?? 0))

    return ROTATION.maxCost * Math.min(1, extraDays / ROTATION.fullAfter)
  }
}

/** The same pieces again cost less the longer ago they were shown. A locked one is there on purpose. */
function repeatedPiecesIn(shown: readonly PieceIds[], { locked }: Draw['situation']) {
  const costs = new Map<ItemId, number>()
  const footwear = shown.at(-1)?.footwear
  if (footwear && footwear === shown.at(-2)?.footwear && !locked.includes(footwear)) {
    costs.set(footwear, REPEATED_FOOTWEAR_COST)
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

  return (outfit: Outfit) => sumOver(outfit, ({ id }) => costs.get(id) ?? 0)
}

/** What people see of an outfit: the top is the middle layer, or the base without one. */
type VisiblePieces = Readonly<Record<'outer' | 'top' | 'bottom' | 'footwear', Item | undefined>>

/** Another shirt under the same sweater still looks like the outfit before. */
function repeatedLooksIn(shown: readonly PieceIds[], { items }: Draw['situation']) {
  const byId = new Map(items.map((item) => [item.id, item]))
  const find = (id: ItemId | undefined) => (id ? byId.get(id) : undefined)
  const recent = shown
    .slice(-REPEATED_LOOK.window)
    .map(({ outer, middle, base, bottom, footwear }) => ({
      outer: find(outer),
      top: find(middle ?? base),
      bottom: find(bottom),
      footwear: find(footwear),
    }))

  return ({ outer, middle, base, bottom, footwear }: Outfit) => {
    const look = { outer, top: middle ?? base, bottom, footwear }
    const has = (isRepeated: (one: VisiblePieces, other: VisiblePieces) => boolean) =>
      recent.some((other) => isRepeated(look, other))

    return (
      (has(isSameBelow) ? REPEATED_LOOK.bottomAndShoes : 0) +
      (has(isSameIndoors) ? REPEATED_LOOK.indoors : paletteCost(look, recent, 'top')) +
      (has(isSameOutdoors) ? REPEATED_LOOK.outdoors : paletteCost(look, recent, 'outer'))
    )
  }
}

/** A change from chinos to jeans can leave the whole palette unchanged. */
function paletteCost(look: VisiblePieces, recent: VisiblePieces[], slot: 'top' | 'outer') {
  const top = look[slot]
  if (!top) return 0
  let similar = false
  for (const other of recent) {
    const previous = other[slot]
    if (!previous || !other.bottom || !other.footwear) continue
    if (
      sameShade(top, previous) &&
      sameShade(look.bottom, other.bottom) &&
      sameShade(look.footwear, other.footwear)
    ) {
      return slot === 'top' ? REPEATED_LOOK.indoorPalette : REPEATED_LOOK.outdoorPalette
    }
    if (
      top.type === previous.type &&
      tone(top) === tone(previous) &&
      tone(look.bottom) === tone(other.bottom) &&
      tone(look.footwear) === tone(other.footwear)
    )
      similar = true
  }
  return similar ? REPEATED_LOOK.similarTones : 0
}

function tone(item: Item | undefined) {
  if (!item) return undefined
  const shade = lightnessOf(item)
  return shade <= DARK_UP_TO ? 'dark' : shade >= 100 - DARK_UP_TO ? 'light' : 'medium'
}

const isSameBelow = (one: VisiblePieces, other: VisiblePieces) =>
  one.bottom?.id === other.bottom?.id && one.footwear?.id === other.footwear?.id

/** Changing only the coat changes nothing once it is off. */
const isSameIndoors = (one: VisiblePieces, other: VisiblePieces) =>
  looksLike(one.bottom, other.bottom) &&
  looksLike(one.top, other.top) &&
  (looksLike(one.outer, other.outer) || looksLike(one.footwear, other.footwear))

/** A coat can hide the whole top. */
const isSameOutdoors = (one: VisiblePieces, other: VisiblePieces) =>
  one.outer !== undefined &&
  looksLike(one.outer, other.outer) &&
  looksLike(one.bottom, other.bottom) &&
  looksLike(one.footwear, other.footwear)

const sameShade = (one: Item | undefined, other: Item | undefined) =>
  one?.primaryColor === other?.primaryColor && tone(one) === tone(other)

const looksLike = (one: Item | undefined, other: Item | undefined) =>
  one?.type === other?.type && sameShade(one, other) && one?.pattern === other?.pattern

function sumOver(outfit: Outfit, costOf: (item: Item, slot: MainSlot) => number): number {
  let sum = 0
  for (const slot of MAIN_SLOTS) {
    const item = outfit[slot]
    if (item) sum += costOf(item, slot)
  }

  return sum
}
