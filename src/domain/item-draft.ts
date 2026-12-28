import { ITEM_TYPES, type ItemType } from './item-types.ts'
import { itemSchema, type Item, type ItemId, type ItemProperties, type WardrobeId } from './item.ts'

/**
 * An item while it is being filled in. It can hold a property that its type does not have, so changing
 * the type and back loses nothing.
 */
export type ItemDraft = Pick<ItemProperties, 'id' | 'wardrobeId' | 'status'> &
  Partial<ItemProperties>

/** What every item needs, in the order the form asks for it. */
const REQUIRED = [
  'drawingId',
  'name',
  'type',
  'primaryColor',
  'pattern',
  'warmth',
  'waterproofing',
  'formality',
  'occasions',
] as const satisfies (keyof ItemProperties)[]

export type RequiredProperty = (typeof REQUIRED)[number]

/** Most clothes have one color all over, so a new item starts that way. */
export function newItemDraft(id: ItemId, wardrobeId: WardrobeId): ItemDraft {
  return { id, wardrobeId, status: 'clean', pattern: 'solid' }
}

export function hasWarmth(type: ItemType): boolean {
  return ITEM_TYPES[type].weather !== 'none'
}

export function hasWaterproofing(type: ItemType): boolean {
  return ITEM_TYPES[type].weather === 'warmth-and-waterproofing'
}

/** The finished item, or the first property that still has to be filled in. */
export function finishItem(draft: ItemDraft): { item: Item } | { missing: RequiredProperty } {
  const { type, warmth, waterproofing, brand, notes, ...shared } = draft
  const needsWarmth = type !== undefined && hasWarmth(type)
  const needsWaterproofing = type !== undefined && hasWaterproofing(type)

  const missing = REQUIRED.find((property) => {
    if (property === 'warmth' && !needsWarmth) return false
    if (property === 'waterproofing' && !needsWaterproofing) return false

    return !isFilledIn(draft[property])
  })
  if (missing) return { missing }

  return {
    item: itemSchema.parse({
      ...shared,
      type,
      brand: brand?.trim() || undefined,
      notes: notes?.trim() || undefined,
      ...(needsWarmth && { warmth }),
      ...(needsWaterproofing && { waterproofing }),
    }),
  }
}

function isFilledIn(value: ItemProperties[RequiredProperty] | undefined): boolean {
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.length > 0

  return value !== undefined
}
