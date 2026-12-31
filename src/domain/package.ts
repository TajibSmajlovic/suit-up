import * as z from 'zod'

import {
  everyProperty,
  figurePlaceSchema,
  itemIdSchema,
  OCCASIONS,
  type FigurePlace,
  type ItemId,
} from './item.ts'

/** Far above any real wardrobe, and low enough that a broken file cannot stop the phone. */
const MOST_ITEMS = 2000

const rules = everyProperty.shape

const descriptionSchema = z.object({
  name: rules.name.exactOptional(),
  type: rules.type.exactOptional(),
  primaryColor: rules.primaryColor.exactOptional(),
  secondaryColor: rules.secondaryColor,
  pattern: rules.pattern.exactOptional(),
  material: rules.material,
  warmth: rules.warmth.exactOptional(),
  waterproofing: rules.waterproofing.exactOptional(),
  lightness: rules.lightness,
  colorStrength: rules.colorStrength,
  colorRole: rules.colorRole,
  blazerStyle: rules.blazerStyle,
  wash: rules.wash,
  hood: rules.hood,
  bulk: rules.bulk,
  neckline: rules.neckline,
  zipStyle: rules.zipStyle,
  layerRoom: rules.layerRoom,
  fitsOverBlazer: rules.fitsOverBlazer,
  formality: rules.formality.exactOptional(),
  occasions: rules.occasions
    .transform((occasions) => OCCASIONS.filter((occasion) => occasions.includes(occasion)))
    .exactOptional(),
  brand: rules.brand,
  purchaseDate: rules.purchaseDate,
  notes: rules.notes,
  hasGraphic: rules.hasGraphic,
})

export const DESCRIBED_PROPERTIES = descriptionSchema.keyof().options

export type DescribedProperty = (typeof DESCRIBED_PROPERTIES)[number]

type Description = Readonly<{
  /** Only what could be read. A property that is missing here still has to be filled in. */
  properties: z.infer<typeof descriptionSchema>
  /** Fields marked for review or rejected by the parser. */
  unsure: readonly DescribedProperty[]
}>

export type PackagedItem = Description &
  Readonly<{
    id: ItemId | undefined
    /** Paths inside the package. */
    drawing: string | undefined
    /** Only of a drawing that the figure can wear. */
    figure: FigurePlace | undefined
    photo: string | undefined
  }>

const packageSchema = z.object({
  version: z.literal(1),
  items: z
    .array(
      z.looseObject({
        id: itemIdSchema.optional().catch(undefined),
        drawing: z.string().optional().catch(undefined),
        figure: figurePlaceSchema.optional().catch(undefined),
        photo: z.string().optional().catch(undefined),
      }),
    )
    .min(1)
    .max(MOST_ITEMS),
})

/** @returns nothing when it is not a package. An item with a part that cannot be read is still an item. */
export function parsePackage(contents: unknown): PackagedItem[] | undefined {
  const items = packageSchema.safeParse(contents).data?.items
  const seen = new Set<ItemId>()

  return items?.map(({ id, drawing, figure, photo, ...fields }) => {
    const firstId = id && !seen.has(id) ? id : undefined
    if (firstId) seen.add(firstId)

    const { properties, unsure } = describe(fields)

    return { id: firstId, drawing, figure, photo, properties, unsure }
  })
}

function describe(fields: Readonly<Record<string, unknown>>): Description {
  const given = Object.fromEntries(
    DESCRIBED_PROPERTIES.flatMap((property) => {
      const field = fields[property]
      const value = typeof field === 'string' ? field.trim() : field

      return value === null || value === undefined || value === '' ? [] : [[property, value]]
    }),
  )
  const parsed = descriptionSchema.safeParse(given)
  const issues = parsed.error?.issues ?? []
  const unreadable = new Set(issues.map(({ path: [property] }) => property))
  for (const key of unreadable) {
    if (typeof key === 'string') delete given[key]
  }
  const properties = parsed.data ?? descriptionSchema.parse(given)

  if (properties.secondaryColor === properties.primaryColor) delete properties.secondaryColor

  const needsReview = z.array(z.unknown()).catch([]).parse(fields['needsReview'])

  return {
    properties,
    unsure: DESCRIBED_PROPERTIES.filter(
      (property) => unreadable.has(property) || needsReview.includes(property),
    ),
  }
}
