import * as z from 'zod'

import { ITEM_TYPES, itemTypes, typesWithWeather, type ItemType } from './item-types.ts'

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

export const BULKS = ['thin', 'regular', 'bulky'] as const
export const NECKLINES = ['crew', 'v-neck', 'buttoned'] as const
export const ZIP_STYLES = ['plain', 'sport'] as const
export const LAYER_ROOMS = ['slim', 'regular', 'roomy'] as const

export const LIGHTNESS = ['light', 'medium', 'dark'] as const
export const COLOR_STRENGTHS = ['neutral', 'muted', 'bright'] as const
export const COLOR_ROLES = ['base', 'accent'] as const
export const BLAZER_STYLES = ['soft', 'classic', 'structured'] as const
export const WASHES = ['even', 'lightly', 'faded'] as const
export const HOODS = ['hooded', 'none'] as const

const hood = z.enum(HOODS).optional()
const wash = z.enum(WASHES).optional()
const blazerStyle = z.enum(BLAZER_STYLES).optional()
const bulk = z.enum(BULKS).optional()
const neckline = z.enum(NECKLINES).optional()
const zipStyle = z.enum(ZIP_STYLES).optional()
const layerRoom = z.enum(LAYER_ROOMS).optional()
const warmth = z.enum(WARMTHS)
const waterproofing = z.enum(WATERPROOFINGS)
const fitsOverBlazer = z.boolean().optional()
const warmTypes = z.enum(typesWithWeather('warmth'))
const layeringTypes = [
  'turtleneck',
  'sweater',
  'sweatshirt',
  'zip-sweatshirt',
  'half-zip',
  'blazer',
] as const
const weatherproofTypes = z.enum(typesWithWeather('warmth-and-waterproofing'))
const blazerOuterwear = ['jacket', 'coat'] as const

export const itemIdSchema = z.uuid().brand('ItemId')
export const wardrobeIdSchema = z.uuid().brand('WardrobeId')
export const imageIdSchema = z.uuid().brand('ImageId')

const position = z.number().min(-1000).max(1000)
const size = z.number().positive().max(1000)

/**
 * Where a drawing goes on the figure, in its units: see `FIGURE` in figure.ts. For gloves it is the place of the
 * left one. Only a real drawing has it. A photo with its background cut out would look wrong there.
 */
export const figurePlaceSchema = z.strictObject({
  x: position,
  y: position,
  width: size,
  height: size,
  /** Corners of the neck or the open front, where the layer below shows. */
  opening: z
    .array(z.tuple([position, position]))
    .min(3)
    .max(100)
    .optional(),
})

const sharedProperties = {
  id: itemIdSchema,
  wardrobeId: wardrobeIdSchema,
  drawingId: imageIdSchema,
  /** Belongs to this one drawing, so another drawing never keeps it. */
  figure: figurePlaceSchema.optional(),
  photoId: imageIdSchema.optional(),
  name: z.string().trim().min(1),
  primaryColor: z.enum(COLORS),
  lightness: z.enum(LIGHTNESS).optional(),
  colorStrength: z.enum(COLOR_STRENGTHS).optional(),
  colorRole: z.enum(COLOR_ROLES).optional(),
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

const itemByType = z.discriminatedUnion('type', [
  z.strictObject({
    ...sharedProperties,
    type: z.enum(typesWithWeather('none')),
  }),
  z.strictObject({
    ...sharedProperties,
    type: warmTypes.exclude(layeringTypes).exclude(['jeans']),
    warmth,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(['jeans']),
    warmth,
    wash,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(['vest']),
    hood,
    waterproofing,
    warmth,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(['blazer']),
    warmth,
    bulk,
    blazerStyle,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(['sweatshirt']),
    warmth,
    bulk,
    hood,
  }),
  z.strictObject({
    ...sharedProperties,
    type: warmTypes
      .extract(layeringTypes)
      .exclude(['sweater', 'zip-sweatshirt', 'sweatshirt', 'blazer']),
    warmth,
    bulk,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(['sweater']),
    warmth,
    bulk,
    neckline,
  }),
  z.strictObject({
    ...sharedProperties,
    type: z.enum(['zip-sweatshirt']),
    hood,
    warmth,
    bulk,
    zipStyle,
  }),
  z.strictObject({
    ...sharedProperties,
    type: weatherproofTypes.exclude(blazerOuterwear).exclude(['vest']),
    warmth,
    waterproofing,
  }),
  z.strictObject({
    ...sharedProperties,
    type: weatherproofTypes.extract(blazerOuterwear),
    hood,
    warmth,
    waterproofing,
    fitsOverBlazer,
    layerRoom,
  }),
])

// Older files can carry a graphic on a non-top. Keep the item readable.
export const itemSchema = itemByType.transform((item) =>
  item.hasGraphic && !canHave(item.type, 'hasGraphic') ? withGraphic(item, false) : item,
)

export type Item = z.infer<typeof itemByType>
export type ItemId = z.infer<typeof itemIdSchema>
export type WardrobeId = z.infer<typeof wardrobeIdSchema>
export type ImageId = z.infer<typeof imageIdSchema>
export type FigurePlace = z.infer<typeof figurePlaceSchema>

/** Every property that an item of some type can have, each with its own rule. */
export const everyProperty = z.object({
  ...sharedProperties,
  type: z.enum(itemTypes),
  warmth,
  waterproofing,
  fitsOverBlazer,
  hood,
  wash,
  blazerStyle,
  bulk,
  layerRoom,
  neckline,
  zipStyle,
  // An item without a graphic stores nothing. In a package, `false` takes it away from an item that has one.
  hasGraphic: z.boolean().optional(),
})

export type ItemProperties = z.infer<typeof everyProperty>

export type Color = Item['primaryColor']
export type Occasion = Item['occasions'][number]
export type ItemStatus = Item['status']

// The form and import use the same properties as the stored item.
const shapes = new Map<ItemType, z.ZodRawShape>()
for (const { shape } of itemByType.options) {
  for (const type of shape.type.options) shapes.set(type, shape)
}

export function canHave(type: ItemType | undefined, property: keyof ItemProperties): boolean {
  if (property === 'hasGraphic') return type !== undefined && ITEM_TYPES[type].section === 'tops'
  if (property === 'type') return true

  const shape = type && shapes.get(type)

  return Object.hasOwn(shape ?? sharedProperties, property)
}

/** An item without a graphic has no such property at all. */
export function withGraphic(item: Item, hasGraphic: boolean): Item {
  const { hasGraphic: _hasGraphic, ...plain } = item

  return hasGraphic && canHave(item.type, 'hasGraphic') ? { ...plain, hasGraphic } : plain
}

/** The pictures an item points to. They are stored, replaced and deleted together with it. */
export function imageIdsOf({ drawingId, photoId }: Item): ImageId[] {
  return photoId ? [drawingId, photoId] : [drawingId]
}
