import { ITEM_STATUSES, type Item } from '@/domain/item.ts'
import { colorsInWardrobe, toggle, type WardrobeFilters } from '@/domain/wardrobe.ts'
import { copy } from '@/lib/copy.ts'

import { ChoicePills } from './choice-pills.tsx'
import { ColorSwatches } from './color-swatches.tsx'

type FilterChoicesProps = {
  items: readonly Item[]
  filters: WardrobeFilters
  onChange: (filters: WardrobeFilters) => void
}

export function FilterChoices({ items, filters, onChange }: FilterChoicesProps) {
  const { colors, statuses } = filters

  return (
    <>
      <section aria-labelledby="color">
        <h2 id="color" className="pt-6 pb-3 text-section">
          {copy.filters.color}
        </h2>
        <ColorSwatches
          colors={colorsInWardrobe(items)}
          chosen={colors ?? []}
          onPress={(color) => onChange({ ...filters, colors: toggle(colors, color) })}
        />
      </section>
      <section aria-labelledby="status">
        <h2 id="status" className="pt-8 pb-3 text-section">
          {copy.filters.status}
        </h2>
        <ChoicePills
          options={ITEM_STATUSES}
          names={copy.statuses}
          chosen={statuses ?? []}
          onPress={(status) => onChange({ ...filters, statuses: toggle(statuses, status) })}
        />
      </section>
    </>
  )
}
