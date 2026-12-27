import { Link } from '@tanstack/react-router'

import type { Section } from '@/domain/item-types.ts'
import type { Item } from '@/domain/item.ts'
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

export function WardrobeList({ items }: { items: readonly Item[] }) {
  return groupBySection(items).map(({ section, items: sectionItems }) => (
    <section key={section} aria-labelledby={section}>
      <h2 id={section} className="pt-6 pb-2.5 text-section">
        {copy.wardrobe.sections[section]}
      </h2>
      <ul className="-mx-4 grid grid-cols-3 gap-x-2 gap-y-4">
        {sectionItems.map((item) => (
          <li key={item.id} className="min-w-0">
            <Link
              to="/wardrobe/$itemId"
              params={{ itemId: item.id }}
              className="flex press flex-col items-center rounded-2xl text-center text-sm"
            >
              <ItemDrawing item={item} className={`w-full ${DRAWING_HEIGHT[section]}`} />
              <span className="mt-2 font-medium wrap-anywhere">{item.name}</span>
              <ItemStatusLabel status={item.status} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ))
}
