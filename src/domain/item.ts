import * as z from 'zod'

import { typesWithWeather } from './item-types.ts'

const COLORS = [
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
] as const

const PATTERNS = ['solid', 'stripes', 'checks', 'print'] as const

const MATERIALS = [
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

const OCCASIONS = ['work', 'date', 'relax'] as const

/** `clean` items can be suggested. `laundry` and `stored` items stay in the wardrobe but cannot. */
const ITEM_STATUSES = ['clean', 'laundry', 'stored'] as const

/** Relative to the same type: a `warm` t-shirt is still cooler than a `light` coat. */
const warmth = z.enum(['light', 'medium', 'warm'])
const waterproofing = z.enum(['none', 'partial', 'full'])

const itemIdSchema = z.uuid().brand('ItemId')
export const imageIdSchema = z.uuid().brand('ImageId')

const sharedProperties = {
  id: itemIdSchema,
  drawingId: imageIdSchema,
  photoId: imageIdSchema.optional(),
  name: z.string().trim().min(1),
  primaryColor: z.enum(COLORS),
  secondaryColor: z.enum(COLORS).optional(),
  pattern: z.enum(PATTERNS),
  material: z.enum(MATERIALS).optional(),
  /** 1 is sport and home, 5 is black tie. */
  formality: z.literal([1, 2, 3, 4, 5]),
  occasions: z.array(z.enum(OCCASIONS)).min(1),
  brand: z.string().optional(),
  purchaseDate: z.iso.date().optional(),
  notes: z.string().optional(),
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
export type ImageId = z.infer<typeof imageIdSchema>
