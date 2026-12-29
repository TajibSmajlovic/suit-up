import * as z from 'zod'

import {
  everyProperty,
  figurePlaceSchema,
  itemIdSchema,
  OCCASIONS,
  type FigurePlace,
  type ItemId,
} from './item.ts'
import { parseJson } from './parse-json.ts'

/** Far above any real wardrobe, and low enough that a broken file cannot stop the phone. */
export const MOST_ITEMS = 2000

const rules = everyProperty.shape

/** Item details from a package or a pasted description, including the wearer's own answers. */
const descriptionSchema = z.object({
  name: rules.name.exactOptional(),
  type: rules.type.exactOptional(),
  primaryColor: rules.primaryColor.exactOptional(),
  secondaryColor: rules.secondaryColor,
  pattern: rules.pattern.exactOptional(),
  material: rules.material,
  warmth: rules.warmth.exactOptional(),
  waterproofing: rules.waterproofing.exactOptional(),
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

export type Description = Readonly<{
  /** Only what could be read. A property that is missing here still has to be filled in. */
  properties: z.infer<typeof descriptionSchema>
  /** What the AI was not sure of, and what it wrote in a way the app does not know. */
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
  const ids = items?.map(({ id }) => id)

  return items?.map(({ id, drawing, figure, photo, ...fields }, index) => {
    const { properties, unsure } = describe(fields)
    // Only one item can keep an id that is there twice.
    const isFirst = ids?.indexOf(id) === index

    return { id: isFirst ? id : undefined, drawing, figure, photo, properties, unsure }
  })
}

/**
 * Finds the properties in what an AI wrote, also when there is other text around them.
 *
 * @returns nothing when there are none.
 */
export function parseAnswer(text: string): Description | undefined {
  // The prompt asks for one object, and none of its values is an object.
  const [json = ''] = text.match(/\{[^{}]*\}/) ?? []
  const description = describe(z.looseObject({}).catch({}).parse(parseJson(json)))

  return Object.keys(description.properties).length > 0 ? description : undefined
}

function describe(fields: Readonly<Record<string, unknown>>): Description {
  const given = Object.fromEntries(
    DESCRIBED_PROPERTIES.flatMap((property) => {
      const value = fields[property]

      return value === null || value === undefined || value === '' ? [] : [[property, value]]
    }),
  )
  const issues = descriptionSchema.safeParse(given).error?.issues ?? []
  const unreadable = new Set(issues.map(({ path: [property] }) => property))
  const readable = Object.entries(given).filter(([property]) => !unreadable.has(property))
  const properties = descriptionSchema.parse(Object.fromEntries(readable))

  // The second color is always another one.
  if (properties.secondaryColor === properties.primaryColor) delete properties.secondaryColor

  const needsReview = z.array(z.unknown()).catch([]).parse(fields['needsReview'])

  return {
    properties,
    unsure: DESCRIBED_PROPERTIES.filter(
      (property) => unreadable.has(property) || needsReview.includes(property),
    ),
  }
}
