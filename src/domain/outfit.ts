import * as z from 'zod'

import { ITEM_TYPES, MAIN_SLOTS, type MainSlot, type Slot } from './item-types.ts'
import { itemIdSchema, type Item } from './item.ts'

/** The clothes and footwear of one suggestion. Accessories come on top of it. */
export type Outfit = Readonly<
  Record<'base' | 'bottom' | 'footwear', Item> & Partial<Record<'middle' | 'outer', Item>>
>

/** An outfit as it is stored: which item sits in which slot. */
export const pieceIdsSchema = z.partialRecord(z.enum(MAIN_SLOTS), itemIdSchema)

export type PieceIds = z.infer<typeof pieceIdsSchema>

export const slotOf = ({ type }: Item): Slot => ITEM_TYPES[type].slot

export const isWaterproof = (item: Item): boolean =>
  'waterproofing' in item && item.waterproofing === 'full'

/** Two of these in one outfit fight with each other. */
export const isStrongPattern = ({ pattern }: Item): boolean =>
  pattern === 'checks' || pattern === 'print'

/** From the outside in, and from the top down. */
export function piecesOf(outfit: Outfit): Item[] {
  return MAIN_SLOTS.flatMap((slot) => outfit[slot] ?? [])
}

export function pieceIdsOf(outfit: Outfit): PieceIds {
  return Object.fromEntries(piecesOf(outfit).map((item) => [slotOf(item), item.id]))
}

/** @returns nothing when one of the pieces is not among these items any more. */
export function findOutfit(ids: PieceIds, items: readonly Item[]): Outfit | undefined {
  const find = (slot: MainSlot) => items.find(({ id }) => id === ids[slot])
  const [base, bottom, footwear] = [find('base'), find('bottom'), find('footwear')]
  const [middle, outer] = [find('middle'), find('outer')]
  if (!base || !bottom || !footwear) return undefined
  if ((ids.middle && !middle) || (ids.outer && !outer)) return undefined

  return { base, bottom, footwear, ...(middle && { middle }), ...(outer && { outer }) }
}

/** The same outfit with another item in one slot, or without the layer in it. */
export function withPiece(outfit: Outfit, slot: MainSlot, item: Item | undefined): Outfit {
  const { middle, outer, ...others } = { ...outfit, [slot]: item ?? outfit[slot] }
  const keeps = (layer: MainSlot) => item !== undefined || layer !== slot

  return {
    ...others,
    ...(middle && keeps('middle') && { middle }),
    ...(outer && keeps('outer') && { outer }),
  }
}

/** In how many slots two outfits differ. */
export function differences(outfit: Outfit, other: PieceIds): number {
  return MAIN_SLOTS.filter((slot) => outfit[slot]?.id !== other[slot]).length
}
