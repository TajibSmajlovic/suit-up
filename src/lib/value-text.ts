import { copy } from './copy.ts'
import { formatDay } from './format-day.ts'

/** An item as far as it is known, by the names that `copy` has for its values. */
type Values = {
  readonly name?: string | undefined
  readonly type?: keyof typeof copy.types | undefined
  readonly primaryColor?: keyof typeof copy.colors | undefined
  readonly secondaryColor?: keyof typeof copy.colors | undefined
  readonly pattern?: keyof typeof copy.patterns | undefined
  readonly material?: keyof typeof copy.materials | undefined
  readonly bulk?: keyof typeof copy.bulk | undefined
  readonly neckline?: keyof typeof copy.neckline | undefined
  readonly zipStyle?: keyof typeof copy.zipStyle | undefined
  readonly layerRoom?: keyof typeof copy.layerRoom | undefined
  readonly warmth?: keyof typeof copy.warmths | undefined
  readonly waterproofing?: keyof typeof copy.waterproofings | undefined
  readonly fitsOverBlazer?: boolean | undefined
  readonly formality?: keyof typeof copy.formalities | undefined
  readonly occasions?: readonly (keyof typeof copy.occasions)[] | undefined
  readonly brand?: string | undefined
  readonly purchaseDate?: string | undefined
  readonly notes?: string | undefined
  readonly hasGraphic?: boolean | undefined
  readonly figure?: object | undefined
}

export const blazerFit = (fits: boolean | undefined): keyof typeof copy.blazerFit =>
  fits === undefined ? 'unknown' : fits ? 'yes' : 'no'

const TEXTS: Readonly<Record<keyof Values, (values: Values) => string | undefined>> = {
  name: ({ name }) => name,
  type: ({ type }) => type && copy.types[type],
  primaryColor: ({ primaryColor }) => primaryColor && copy.colors[primaryColor],
  secondaryColor: ({ secondaryColor }) => secondaryColor && copy.colors[secondaryColor],
  pattern: ({ pattern }) => pattern && copy.patterns[pattern],
  material: ({ material }) => material && copy.materials[material],
  bulk: ({ bulk }) => bulk && copy.bulk[bulk],
  neckline: ({ neckline }) => neckline && copy.neckline[neckline],
  zipStyle: ({ zipStyle }) => zipStyle && copy.zipStyle[zipStyle],
  layerRoom: ({ layerRoom }) => layerRoom && copy.layerRoom[layerRoom],
  warmth: ({ warmth }) => warmth && copy.warmths[warmth],
  waterproofing: ({ waterproofing }) => waterproofing && copy.waterproofings[waterproofing],
  fitsOverBlazer: ({ fitsOverBlazer }) =>
    fitsOverBlazer === undefined ? undefined : copy.blazerFit[blazerFit(fitsOverBlazer)],
  formality: ({ formality }) => formality && `${formality}, ${copy.formalities[formality].name}`,
  occasions: ({ occasions }) => occasions?.map((name) => copy.occasions[name]).join(', '),
  brand: ({ brand }) => brand,
  purchaseDate: ({ purchaseDate }) => purchaseDate && formatDay(purchaseDate),
  notes: ({ notes }) => notes,
  hasGraphic: ({ hasGraphic }) =>
    hasGraphic === undefined ? undefined : copy.graphic[hasGraphic ? 'yes' : 'no'],
  figure: ({ figure }) => figure && copy.hasFigure,
}

/** How the app writes the value of a property. Nothing when it is not known. */
export function valueText(property: keyof Values, values: Values): string | undefined {
  return TEXTS[property](values)
}
