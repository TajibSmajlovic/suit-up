import { ITEM_TYPES, type ItemType } from './item-types.ts'
import {
  canFitBlazer,
  canSetBulk,
  itemSchema,
  type Item,
  type ItemId,
  type ItemProperties,
  type WardrobeId,
} from './item.ts'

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

/** Which properties make sense for this type of item. */
export function canHave(type: ItemType | undefined, property: keyof ItemProperties): boolean {
  const weather = type === undefined ? 'none' : ITEM_TYPES[type].weather

  if (property === 'warmth') return weather !== 'none'
  if (property === 'waterproofing') return weather === 'warmth-and-waterproofing'
  if (property === 'fitsOverBlazer' || property === 'layerRoom') return canFitBlazer(type)
  if (property === 'bulk') return canSetBulk(type)
  if (property === 'neckline') return type === 'sweater'
  if (property === 'zipStyle') return type === 'zip-sweatshirt'
  if (property === 'hasGraphic') return type !== undefined && ITEM_TYPES[type].section === 'tops'

  return true
}

/** The finished item, or the first property that still has to be filled in. */
export function finishItem(draft: ItemDraft): { item: Item } | { missing: RequiredProperty } {
  const {
    type,
    warmth,
    waterproofing,
    brand,
    notes,
    hasGraphic,
    fitsOverBlazer,
    bulk,
    neckline,
    zipStyle,
    layerRoom,
    ...shared
  } = draft
  const missing = REQUIRED.find(
    (property) => canHave(type, property) && !isFilledIn(draft[property]),
  )
  if (missing) return { missing }

  return {
    item: itemSchema.parse({
      ...shared,
      type,
      brand: brand?.trim() || undefined,
      notes: notes?.trim() || undefined,
      ...(canHave(type, 'warmth') && { warmth }),
      ...(canHave(type, 'waterproofing') && { waterproofing }),
      ...(canFitBlazer(type) && fitsOverBlazer !== undefined && { fitsOverBlazer }),
      ...(canSetBulk(type) && bulk && { bulk }),
      ...(type === 'sweater' && neckline && { neckline }),
      ...(type === 'zip-sweatshirt' && zipStyle && { zipStyle }),
      ...(canFitBlazer(type) && layerRoom && { layerRoom }),
      ...(canHave(type, 'hasGraphic') && hasGraphic && { hasGraphic }),
    }),
  }
}

function isFilledIn(value: ItemProperties[RequiredProperty] | undefined): boolean {
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.length > 0

  return value !== undefined
}
