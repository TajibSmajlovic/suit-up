import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { CheckIcon } from '@/components/icons.tsx'
import type { Section } from '@/domain/item-types.ts'
import type { Item, ItemId } from '@/domain/item.ts'
import { groupBySection } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { ItemDrawing } from './item-picture.tsx'
import { ItemStatusLabel } from './item-status-label.tsx'

const DRAWING_HEIGHT = {
  hats: 'h-20',
  outerwear: 'h-36',
  tops: 'h-32',
  bottoms: 'h-40',
  footwear: 'h-20',
  accessories: 'h-24',
} as const satisfies Record<Section, string>

const TILE = 'relative flex w-full press flex-col items-center rounded-2xl text-center text-sm'

/** Every item leads to its page. */
export function WardrobeList({ items }: { items: readonly Item[] }) {
  return (
    <Sections items={items}>
      {(item, section) => (
        <Link to="/wardrobe/$itemId" params={{ itemId: item.id }} className={TILE}>
          <Tile item={item} section={section} />
        </Link>
      )}
    </Sections>
  )
}

type ChoosableListProps = {
  items: readonly Item[]
  chosen: readonly ItemId[]
  onPress: (id: ItemId) => void
}

/** The same list, where a tap marks an item. */
export function ChoosableWardrobeList({ items, chosen, onPress }: ChoosableListProps) {
  return (
    <Sections items={items}>
      {(item, section) => (
        <button
          type="button"
          aria-pressed={chosen.includes(item.id)}
          onClick={() => onPress(item.id)}
          className={`group ${TILE}`}
        >
          <Tile item={item} section={section} />
          <span className="absolute top-0 right-2 grid size-7 place-items-center rounded-full border-2 border-input bg-card text-transparent group-aria-pressed:border-primary group-aria-pressed:bg-primary group-aria-pressed:text-primary-foreground [&_svg]:size-4.5">
            <CheckIcon />
          </span>
        </button>
      )}
    </Sections>
  )
}

type SectionsProps = {
  items: readonly Item[]
  children: (item: Item, section: Section) => ReactNode
}

function Sections({ items, children }: SectionsProps) {
  return groupBySection(items).map(({ section, items: sectionItems }) => (
    <section key={section} aria-labelledby={section}>
      <h2 id={section} className="pt-6 pb-2.5 text-section">
        {copy.wardrobe.sections[section]}
      </h2>
      <ul className="-mx-4 grid grid-cols-3 gap-x-2 gap-y-4">
        {sectionItems.map((item) => (
          <li key={item.id} className="min-w-0">
            {children(item, section)}
          </li>
        ))}
      </ul>
    </section>
  ))
}

function Tile({ item, section }: { item: Item; section: Section }) {
  return (
    <>
      <ItemDrawing item={item} className={`w-full ${DRAWING_HEIGHT[section]}`} />
      <span className="mt-2 font-medium wrap-anywhere">{item.name}</span>
      <ItemStatusLabel status={item.status} />
    </>
  )
}
