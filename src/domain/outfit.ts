import * as z from 'zod'

import { ITEM_TYPES, MAIN_SLOTS, type ItemType, type MainSlot, type Slot } from './item-types.ts'
import { itemIdSchema, type Item } from './item.ts'

/** The clothes and footwear of one suggestion. Accessories come on top of it. */
export type Outfit = Readonly<
  Record<'base' | 'bottom' | 'footwear', Item> & {
    [LayerSlot in 'middle' | 'outer']?: Item | undefined
  }
>

/** An outfit as it is stored: which item sits in which slot. */
export const pieceIdsSchema = z.partialRecord(z.enum(MAIN_SLOTS), itemIdSchema)

export type PieceIds = z.infer<typeof pieceIdsSchema>

export const slotOf = ({ type }: Item): Slot => ITEM_TYPES[type].slot

export const isWaterproof = (item: Item): boolean =>
  'waterproofing' in item && item.waterproofing === 'full'

/** Tiny dots or lines look plain from a distance, so a fine pattern does not count as one. */
export const hasVisiblePattern = ({ pattern }: Item): boolean =>
  pattern !== 'solid' && pattern !== 'fine'

/** Two of these in one outfit fight with each other. */
export const isStrongPattern = ({ pattern }: Item): boolean =>
  pattern === 'checks' || pattern === 'print'

/** Blue is the color that denim is expected to have, so it does not stand out. */
export const isPlainDenim = ({ type, material, primaryColor }: Item): boolean =>
  (type === 'jeans' || material === 'denim') &&
  (primaryColor === 'blue' || primaryColor === 'light-blue')

/** The same rule for stored clothes and for the traits used while scoring. */
type Layer = { type: ItemType | 'none'; fitsOverBlazer?: boolean | undefined }

export function layersFit(middle: Layer | undefined, outer: Layer | undefined): boolean {
  return middle?.type !== 'blazer' || outer?.fitsOverBlazer !== false
}

/** From the outside in, and from the top down. */
export function piecesOf(outfit: Outfit): Item[] {
  return MAIN_SLOTS.flatMap((slot) => outfit[slot] ?? [])
}

export function pieceIdsOf(outfit: Outfit): PieceIds {
  return Object.fromEntries(
    MAIN_SLOTS.flatMap((slot) => (outfit[slot] ? [[slot, outfit[slot].id]] : [])),
  )
}

/**
 * @returns nothing when one of the pieces is not among these items any more, or when its type has changed
 *   to one that is worn elsewhere, or when the layers no longer fit together.
 */
export function findOutfit(ids: PieceIds, items: readonly Item[]): Outfit | undefined {
  const find = (slot: MainSlot) =>
    items.find((item) => item.id === ids[slot] && slotOf(item) === slot)
  const [base, bottom, footwear] = [find('base'), find('bottom'), find('footwear')]
  const [middle, outer] = [find('middle'), find('outer')]
  if (!base || !bottom || !footwear) return undefined
  if ((ids.middle && !middle) || (ids.outer && !outer)) return undefined
  if (!layersFit(middle, outer)) return undefined

  return { base, bottom, footwear, middle, outer }
}

/** The same outfit with another item in one slot, or without the layer in it. */
export function withPiece<Changed extends MainSlot>(
  outfit: Outfit,
  slot: Changed,
  item: Outfit[Changed],
): Outfit {
  return { ...outfit, [slot]: item }
}

/** Everything that is worn under an outer layer. */
export const INSIDE_SLOTS = MAIN_SLOTS.filter((slot) => slot !== 'outer')

/** In how many slots two outfits differ. */
export function differences(
  outfit: Outfit,
  other: PieceIds,
  slots: readonly MainSlot[] = MAIN_SLOTS,
): number {
  let count = 0
  for (const slot of slots) {
    if (outfit[slot]?.id !== other[slot]) count += 1
  }

  return count
}
