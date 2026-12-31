import * as z from 'zod'

import { ITEM_TYPES, itemTypes, SECTIONS, type Section } from './item-types.ts'
import {
  COLORS,
  ITEM_STATUSES,
  OCCASIONS,
  wardrobeIdSchema,
  type Color,
  type Item,
} from './item.ts'
import { placeSchema } from './place.ts'
import { preferencesSchema } from './preferences.ts'
import type { WearByItem } from './worn.ts'

/** The clothes at one place, such as a flat. Every item is in exactly one. */
export const wardrobeSchema = z.strictObject({
  id: wardrobeIdSchema,
  name: z.string().trim().min(1),
  place: placeSchema.optional(),
  preferences: preferencesSchema.optional(),
})

export type Wardrobe = z.infer<typeof wardrobeSchema>

/** The app always has a wardrobe, so nothing has to handle having none. */
export const wardrobesSchema = z.tuple([wardrobeSchema], wardrobeSchema)

export type Wardrobes = z.infer<typeof wardrobesSchema>

/** The wardrobe chosen last, or the first one when that one is gone. */
export function findChosen(wardrobes: Wardrobes, chosenId: string | null): Wardrobe {
  return wardrobes.find(({ id }) => id === chosenId) ?? wardrobes[0]
}

export function itemsIn(wardrobe: Wardrobe, items: readonly Item[]): Item[] {
  return items.filter(({ wardrobeId }) => wardrobeId === wardrobe.id)
}

export type WardrobeSection = Readonly<{ section: Section; items: readonly Item[] }>

export const WEAR_ORDERS = ['least', 'most'] as const
export type WearOrder = Readonly<{ order: (typeof WEAR_ORDERS)[number]; stats: WearByItem }>

/** Sections stay in head-to-toe order, even when the items in them change order. */
export function groupBySection(items: readonly Item[], sort?: WearOrder): WardrobeSection[] {
  const itemsBySection = Map.groupBy(
    items.toSorted(sort ? byWear(sort) : byTypeAndName),
    (item) => ITEM_TYPES[item.type].section,
  )

  return SECTIONS.flatMap((section) => {
    const sectionItems = itemsBySection.get(section)

    return sectionItems ? [{ section, items: sectionItems }] : []
  })
}

/** By the days worn lately, and then by all of them. */
function byWear({ order, stats }: WearOrder) {
  const direction = order === 'least' ? 1 : -1

  return (one: Item, other: Item) => {
    const wear = stats.get(one.id)
    const otherWear = stats.get(other.id)
    const byRecent = (wear?.recent ?? 0) - (otherWear?.recent ?? 0)
    const byTotal = (wear?.total ?? 0) - (otherWear?.total ?? 0)

    return direction * (byRecent || byTotal) || byTypeAndName(one, other)
  }
}

function byTypeAndName(one: Item, other: Item): number {
  const byType = itemTypes.indexOf(one.type) - itemTypes.indexOf(other.type)

  return byType || one.name.localeCompare(other.name)
}

/** Filters come from the address, so a part that cannot be read is dropped instead of failing. */
export const wardrobeFiltersSchema = z.object({
  sort: z.enum(WEAR_ORDERS).optional().catch(undefined),
  occasion: z.enum(OCCASIONS).optional().catch(undefined),
  colors: z.array(z.enum(COLORS)).optional().catch(undefined),
  statuses: z.array(z.enum(ITEM_STATUSES)).optional().catch(undefined),
})

export type WardrobeFilters = z.infer<typeof wardrobeFiltersSchema>

/** An item has to pass every filter that is set, with any one of the values chosen in it. */
export function filterItems(items: readonly Item[], filters: WardrobeFilters): Item[] {
  const { occasion, colors, statuses } = filters

  return items.filter(
    (item) =>
      (!occasion || item.occasions.includes(occasion)) &&
      (!colors || colorsOf(item).some((color) => colors.includes(color))) &&
      (!statuses || statuses.includes(item.status)),
  )
}

/** Adds a value to a filter, or takes it away. A filter without values is no filter. */
export function toggle<Value>(values: readonly Value[] = [], value: Value): Value[] | undefined {
  const toggled = values.includes(value)
    ? values.filter((other) => other !== value)
    : [...values, value]

  return toggled.length > 0 ? toggled : undefined
}

export function colorsInWardrobe(items: readonly Item[]): Color[] {
  const owned = new Set(items.flatMap(colorsOf))

  return COLORS.filter((color) => owned.has(color))
}

function colorsOf({ primaryColor, secondaryColor }: Item): Color[] {
  return secondaryColor ? [primaryColor, secondaryColor] : [primaryColor]
}
