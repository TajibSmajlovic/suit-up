import { copy } from './copy.ts'
import { formatDay } from './format-day.ts'

const labels = {
  type: copy.types,
  primaryColor: copy.colors,
  secondaryColor: copy.colors,
  pattern: copy.patterns,
  material: copy.materials,
  lightness: copy.lightness,
  colorStrength: copy.colorStrength,
  colorRole: copy.colorRole,
  blazerStyle: copy.blazerStyle,
  wash: copy.wash,
  hood: copy.hood,
  bulk: copy.bulk,
  neckline: copy.neckline,
  zipStyle: copy.zipStyle,
  layerRoom: copy.layerRoom,
  warmth: copy.warmths,
  waterproofing: copy.waterproofings,
}

type Values = Formatted & {
  readonly [Field in keyof typeof labels]?: keyof (typeof labels)[Field] | undefined
}

type Formatted = {
  readonly name?: string | undefined
  readonly fitsOverBlazer?: boolean | undefined
  readonly formality?: keyof typeof copy.formalities | undefined
  readonly occasions?: readonly (keyof typeof copy.occasions)[] | undefined
  readonly brand?: string | undefined
  readonly purchaseDate?: string | undefined
  readonly notes?: string | undefined
  readonly hasGraphic?: boolean | undefined
}

export const blazerFit = (fits: boolean | undefined): keyof typeof copy.blazerFit =>
  fits === undefined ? 'unknown' : fits ? 'yes' : 'no'

const formatters: Record<keyof Formatted, (values: Formatted) => string | undefined> = {
  name: ({ name }) => name,
  brand: ({ brand }) => brand,
  notes: ({ notes }) => notes,
  purchaseDate: ({ purchaseDate }) => purchaseDate && formatDay(purchaseDate),
  formality: ({ formality }) => formality && `${formality}, ${copy.formalities[formality].name}`,
  occasions: ({ occasions }) => occasions?.map((name) => copy.occasions[name]).join(', '),
  fitsOverBlazer: ({ fitsOverBlazer }) =>
    fitsOverBlazer === undefined ? undefined : copy.blazerFit[blazerFit(fitsOverBlazer)],
  hasGraphic: ({ hasGraphic }) =>
    hasGraphic === undefined ? undefined : copy.graphic[hasGraphic ? 'yes' : 'no'],
}

const hasLabels = (field: keyof Values): field is keyof typeof labels =>
  Object.hasOwn(labels, field)

/** How the app writes a property when its value is known. */
export function valueText(property: keyof Values, values: Values): string | undefined {
  if (!hasLabels(property)) return formatters[property](values)
  const names: Readonly<Record<string, string>> = labels[property]
  const value = values[property]

  return value && names[value]
}
