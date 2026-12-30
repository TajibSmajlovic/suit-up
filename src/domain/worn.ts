import * as z from 'zod'

import { MAIN_SLOTS } from './item-types.ts'
import { itemIdSchema, OCCASIONS, type Item, type ItemId } from './item.ts'
import { isSameMoment, momentSchema, PARTS, type Moment } from './moment.ts'
import { differences, pieceIdsOf, pieceIdsSchema, type Outfit, type PieceIds } from './outfit.ts'
import type { Look } from './plan.ts'
import { ROTATION } from './suggestion-rules.ts'

/** What the owner wore. There is one for each occasion of a day and of a night, so saving another one replaces it. */
export const wornOutfitSchema = z.strictObject({
  ...momentSchema.shape,
  occasion: z.enum(OCCASIONS),
  pieces: pieceIdsSchema,
  accessories: z.array(itemIdSchema),
})

export type WornOutfit = z.infer<typeof wornOutfitSchema>

/** The clothes of one worn outfit, and how many days before the day of the plan that was. */
export type Wear = Readonly<{ pieces: PieceIds; accessories: readonly ItemId[]; daysAgo: number }>

export type WearStats = Readonly<{ lastDaysAgo: number; recent: number; total: number }>
export type WearByItem = ReadonlyMap<ItemId, WearStats>

/** The same item worn for two occasions on one day counts once. */
export function wearByItem(worn: readonly Wear[]): WearByItem {
  const days = new Map<ItemId, Set<number>>()
  for (const entry of worn) {
    const { daysAgo } = entry
    if (daysAgo < 0) continue
    for (const id of idsIn(entry)) {
      const previous = days.get(id)
      if (previous) previous.add(daysAgo)
      else days.set(id, new Set([daysAgo]))
    }
  }

  const stats = new Map<ItemId, WearStats>()
  for (const [id, dates] of days) {
    let lastDaysAgo = Infinity
    let recent = 0
    for (const daysAgo of dates) {
      lastDaysAgo = Math.min(lastDaysAgo, daysAgo)
      if (daysAgo < ROTATION.days) recent++
    }
    stats.set(id, { lastDaysAgo, recent, total: dates.size })
  }
  return stats
}

export function wornOutfitOf(
  { outfit, accessories, situation }: Look,
  { day, part }: Moment,
): WornOutfit {
  return {
    day,
    part,
    occasion: situation.occasion,
    pieces: pieceIdsOf(outfit),
    accessories: accessories.map(({ id }) => id),
  }
}

/** Accessories do not count: they follow the weather, which changes through the day. */
export function isWornOn(
  moment: Moment,
  { outfit, situation }: Look,
  worn: readonly WornOutfit[],
): boolean {
  const saved = worn.find(
    (other) => isSameMoment(other, moment) && other.occasion === situation.occasion,
  )

  return saved !== undefined && isSameOutfit(outfit, saved.pieces)
}

const isSameOutfit = (outfit: Outfit, pieces: PieceIds) => differences(outfit, pieces) === 0

function newestFirst(worn: readonly WornOutfit[]): WornOutfit[] {
  return worn.toSorted(
    (one, other) =>
      other.day.localeCompare(one.day) ||
      PARTS.indexOf(one.part) - PARTS.indexOf(other.part) ||
      OCCASIONS.indexOf(one.occasion) - OCCASIONS.indexOf(other.occasion),
  )
}

export type PastOutfit = Readonly<{
  worn: WornOutfit
  pieces: readonly Item[]
  accessories: readonly Item[]
  /** How many of its items are not in any wardrobe any more. */
  deleted: number
}>

export type PastDay = Readonly<{ day: string; outfits: readonly PastOutfit[] }>

/** The newest day first. An outfit is left out when nothing of it is left. */
export function pastDays(worn: readonly WornOutfit[], items: readonly Item[]): PastDay[] {
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const find = (ids: readonly ItemId[]) => ids.flatMap((id) => itemsById.get(id) ?? [])

  const outfits = newestFirst(worn).map((outfit): PastOutfit => {
    const pieces = find(piecesIn(outfit))
    const accessories = find(outfit.accessories)
    const deleted = idsIn(outfit).length - pieces.length - accessories.length

    return { worn: outfit, pieces, accessories, deleted }
  })
  const shown = outfits.filter(({ pieces, accessories }) => pieces.length + accessories.length > 0)

  return Array.from(
    Map.groupBy(shown, (outfit) => outfit.worn.day),
    ([day, ofDay]) => ({ day, outfits: ofDay }),
  )
}

const idsIn = (outfit: Pick<Wear, 'pieces' | 'accessories'>): ItemId[] => [
  ...piecesIn(outfit),
  ...outfit.accessories,
]

/** From the outside in, as an outfit is always shown. */
const piecesIn = ({ pieces }: Pick<Wear, 'pieces'>): ItemId[] =>
  MAIN_SLOTS.flatMap((slot) => pieces[slot] ?? [])
