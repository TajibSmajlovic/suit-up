import * as z from 'zod'

import { ITEM_TYPES, itemTypes, SECTIONS, type Section } from './item-types.ts'
import { COLORS, ITEM_STATUSES, OCCASIONS, type Color, type Item } from './item.ts'

export type WardrobeSection = Readonly<{ section: Section; items: readonly Item[] }>

/**
 * Lists items under their sections, head to toe. The same types stand together, by name. Sections
 * without items are left out.
 */
export function groupBySection(items: readonly Item[]): WardrobeSection[] {
  const itemsBySection = Map.groupBy(
    items.toSorted(byTypeAndName),
    (item) => ITEM_TYPES[item.type].section,
  )

  return SECTIONS.flatMap((section) => {
    const sectionItems = itemsBySection.get(section)

    return sectionItems ? [{ section, items: sectionItems }] : []
  })
}

function byTypeAndName(one: Item, other: Item): number {
  const byType = itemTypes.indexOf(one.type) - itemTypes.indexOf(other.type)

  // The owner names the clothes in Bosnian.
  return byType || one.name.localeCompare(other.name, 'bs')
}

/** Filters come from the address, so a part that cannot be read is dropped instead of failing. */
export const wardrobeFiltersSchema = z.object({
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

/** The colors that at least one item has, in the usual order. */
export function colorsInWardrobe(items: readonly Item[]): Color[] {
  const owned = new Set(items.flatMap(colorsOf))

  return COLORS.filter((color) => owned.has(color))
}

function colorsOf({ primaryColor, secondaryColor }: Item): Color[] {
  return secondaryColor ? [primaryColor, secondaryColor] : [primaryColor]
}
