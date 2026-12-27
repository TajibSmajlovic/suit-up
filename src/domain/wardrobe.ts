import { ITEM_TYPES, SECTIONS, type Section } from './item-types.ts'
import type { Item } from './item.ts'

export type WardrobeSection = Readonly<{ section: Section; items: readonly Item[] }>

/** Lists items under their sections, head to toe. Sections without items are left out. */
export function groupBySection(items: readonly Item[]): WardrobeSection[] {
  const itemsBySection = Map.groupBy(items, (item) => ITEM_TYPES[item.type].section)

  return SECTIONS.flatMap((section) => {
    const sectionItems = itemsBySection.get(section)

    return sectionItems ? [{ section, items: sectionItems }] : []
  })
}
