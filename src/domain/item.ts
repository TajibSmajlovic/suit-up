import * as z from 'zod'

import { itemTypes, typesWithWeather } from './item-types.ts'

// Zod would build faster parsers out of text, which the security policy of the app forbids. Every other
// schema is made after this one.
z.config({ jitless: true })

export const COLORS = [
  'black',
  'white',
  'gray',
  'dark-gray',
  'navy',
  'blue',
  'light-blue',
  'green',
  'olive',
  'brown',
  'beige',
  'burgundy',
  'red',
  'yellow',
  'teal',
  'light-green',
  'taupe',
  'pink',
] as const

export const PATTERNS = ['solid', 'fine', 'stripes', 'checks', 'print'] as const

export const MATERIALS = [
  'cotton',
  'linen',
  'wool',
  'leather',
  'suede',
  'denim',
  'synthetic',
  'gore-tex',
  'other',
] as const

export const OCCASIONS = ['work', 'date', 'relax'] as const

/** `clean` items can be suggested. `laundry` and `stored` items stay in the wardrobe but cannot. */
export const ITEM_STATUSES = ['clean', 'laundry', 'stored'] as const

/** Relative to the same type: a `warm` t-shirt is still cooler than a `light` coat. */
export const WARMTHS = ['light', 'medium', 'warm'] as const
export const WATERPROOFINGS = ['none', 'partial', 'full'] as const

/** 1 is sport and home, 5 is black tie. */
export const FORMALITIES = [1, 2, 3, 4, 5] as const

const warmth = z.enum(WARMTHS)
const waterproofing = z.enum(WATERPROOFINGS)

export const itemIdSchema = z.uuid().brand('ItemId')
export const wardrobeIdSchema = z.uuid().brand('WardrobeId')
export const imageIdSchema = z.uuid().brand('ImageId')

const sharedProperties = {
  id: itemIdSchema,
  wardrobeId: wardrobeIdSchema,
  drawingId: imageIdSchema,
  photoId: imageIdSchema.optional(),
  name: z.string().trim().min(1),
  primaryColor: z.enum(COLORS),
  secondaryColor: z.enum(COLORS).optional(),
  pattern: z.enum(PATTERNS),
  material: z.enum(MATERIALS).optional(),
  formality: z.literal(FORMALITIES),
  occasions: z.array(z.enum(OCCASIONS)).min(1),
  brand: z.string().optional(),
  purchaseDate: z.iso.date().optional(),
  notes: z.string().optional(),
  /** Lettering, a logo larger than a small emblem, or a picture that people notice. */
  hasGraphic: z.literal(true).optional(),
  status: z.enum(ITEM_STATUSES),
}

/** One piece of clothing, footwear or accessory, as the wardrobe stores it. */
export const itemSchema = z.discriminatedUnion('type', [
  z.strictObject({
    ...sharedProperties,
    type: z.enum(typesWithWeather('none')),
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(typesWithWeather('warmth')),
    warmth,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(typesWithWeather('warmth-and-waterproofing')),
    warmth,
    waterproofing,
  }),
])

export type Item = z.infer<typeof itemSchema>
export type ItemId = z.infer<typeof itemIdSchema>
export type WardrobeId = z.infer<typeof wardrobeIdSchema>
export type ImageId = z.infer<typeof imageIdSchema>

/** Every property that an item of some type can have, each with its own rule. */
export const everyProperty = z.object({
  ...sharedProperties,
  type: z.enum(itemTypes),
  warmth,
  waterproofing,
  // An item without a graphic stores nothing. In a package, `false` takes it away from an item that has one.
  hasGraphic: z.boolean().optional(),
})

export type ItemProperties = z.infer<typeof everyProperty>

export type Color = Item['primaryColor']
export type Occasion = Item['occasions'][number]
export type ItemStatus = Item['status']

/** An item without a graphic has no such property at all. */
export function withGraphic(item: Item, hasGraphic: boolean): Item {
  const { hasGraphic: _hasGraphic, ...plain } = item

  return hasGraphic ? { ...plain, hasGraphic } : plain
}

/** The pictures an item points to. They are stored, replaced and deleted together with it. */
export function imageIdsOf({ drawingId, photoId }: Item): ImageId[] {
  return photoId ? [drawingId, photoId] : [drawingId]
}
