import {
  canHave,
  everyProperty,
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

const properties = everyProperty.keyof().options

/** The finished item, or the first property that still has to be filled in. */
export function finishItem(draft: ItemDraft): { item: Item } | { missing: RequiredProperty } {
  const missing = REQUIRED.find(
    (property) => canHave(draft.type, property) && !isFilledIn(draft[property]),
  )
  if (missing) return { missing }

  const item = { ...draft, brand: draft.brand?.trim(), notes: draft.notes?.trim() }
  if (item.secondaryColor === item.primaryColor) delete item.secondaryColor
  if (!item.hasGraphic) delete item.hasGraphic

  for (const property of properties) {
    if (!canHave(item.type, property) || item[property] === undefined || item[property] === '') {
      delete item[property]
    }
  }

  return { item: itemSchema.parse(item) }
}

function isFilledIn(value: ItemProperties[RequiredProperty] | undefined): boolean {
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.length > 0

  return value !== undefined
}
